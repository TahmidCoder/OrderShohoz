import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import Order from "@/models/Order";
import { getMaxOrders } from "@/lib/planRestrictions";
import { calculateOrderItemsTotal, getOrderQuantity } from "@/lib/orderPricing";
import { requireActiveAccount } from "@/lib/accountAccess";
import { createOrderCapability } from "@/lib/orderCapability";

// GET - Fetch all orders for authenticated user
export async function GET(req) {
  try {
    const session = await auth();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const formId = searchParams.get("formId");
    const status = searchParams.get("status");

    const account = await requireActiveAccount(session.user.id);
    if (!account.active) {
      return NextResponse.json({ error: account.reason }, { status: 403 });
    }

    const query = { userId: session.user.id };
    if (formId) query.formId = formId;
    if (status) query.status = status;

    let orders = await Order.find(query)
      .populate("formId", "title slug productName")
      .sort({ createdAt: -1 });

    const User = (await import("@/models/User")).default;
    const user = await User.findById(session.user.id);
    const now = Date.now();
    const trialActive = Boolean(user?.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now);
    const paidActive = Boolean(
      user?.plan === "pro" &&
      user?.planExpiresAt &&
      new Date(user.planExpiresAt).getTime() > now
    );
    const plan = trialActive || paidActive ? "pro" : user?.plan || "free";

    // Filter orders if user is Free plan: Show all past month orders, but only limited number from current month
    let hiddenOrdersCount = 0;

    if (plan === "free") {
      const currentMonth = new Date();
      currentMonth.setDate(1);
      currentMonth.setHours(0, 0, 0, 0);

      const pastOrders = orders.filter(
        (o) => new Date(o.createdAt) < currentMonth,
      );
      const currentMonthOrders = orders
        .filter((o) => new Date(o.createdAt) >= currentMonth)
        .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // Sort oldest first

      const maxOrders = getMaxOrders(plan);
      const allowedCurrentOrders = currentMonthOrders.slice(0, maxOrders);

      // Calculate hidden count
      hiddenOrdersCount = Math.max(0, currentMonthOrders.length - maxOrders);

      // Re-combine and re-sort by Newest First
      orders = [...allowedCurrentOrders, ...pastOrders].sort(
        (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      );
    }

    return NextResponse.json({ orders, hiddenOrdersCount }, { status: 200 });
  } catch (error) {
    console.error("Get orders error:", error);
    return NextResponse.json(
      { error: "Failed to fetch orders" },
      { status: 500 },
    );
  }
}

// POST - Create new order (from public form)
export async function POST(req) {
  try {
    const body = await req.json();
    const {
      formId,
      customerData,
      paymentMethod,
      deliveryCharge,
      manual,
    } = body;

    if (!formId || !customerData || !paymentMethod) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 },
      );
    }

    // Get form to verify it exists and get userId
    const Form = (await import("@/models/Form")).default;
    const form = await Form.findById(formId);

    if (!form) {
      return NextResponse.json({ error: "Form not found" }, { status: 404 });
    }
    const account = await requireActiveAccount(form.userId);
    if (!account.active) {
      return NextResponse.json({ error: "Store account is inactive" }, { status: 403 });
    }

    if (manual) {
      const session = await auth();
      if (!session) {
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (String(form.userId) !== session.user.id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    if (form.isEnabled === false) {
      return NextResponse.json(
        {
          error:
            "This form is currently disabled. Please contact the merchant.",
        },
        { status: 403 },
      );
    }

    const quantity = getOrderQuantity(form, customerData);
    if (quantity === null) {
      return NextResponse.json(
        { error: "Please enter a valid product quantity" },
        { status: 400 },
      );
    }

    // Order limit check removed as per new requirement: Free users can receive unlimited orders but can't see them all.

    // Get Form Owner
    const User = (await import("@/models/User")).default;
    const user = await User.findById(form.userId);
    const ownerPlan = user?.plan || "free";
    const { hasFeatureAccess } = await import("@/lib/planRestrictions");

    // decreasing stock logic continues...

    const order = await Order.create({
      formId,
      userId: form.userId,
      customerData,
      paymentMethod,
      deliveryCharge: deliveryCharge || 0,
      totalAmount: calculateOrderItemsTotal(form.price, quantity),
      quantity,
      status: "pending",
    });

    try {
      const Customer = (await import("@/models/Customer")).default;
      const { recordOrderCustomer } = await import("@/lib/customer");
      const customer = await recordOrderCustomer({
        Customer,
        userId: form.userId,
        customerData,
      });
      order.customerId = customer._id;
      await order.save();
    } catch (customerError) {
      console.error("Customer record creation failed:", customerError);
      await Order.findByIdAndDelete(order._id);
      return NextResponse.json(
        { error: "Failed to save customer details for this order" },
        { status: 500 },
      );
    }

    // Create notification for the user
    try {
      const Notification = (await import("@/models/Notification")).default;
      await Notification.create({
        userId: form.userId,
        type: "new_order",
        orderId: order._id,
        message: `New order #${order._id.toString().slice(-6).toUpperCase()} received from ${Object.values(customerData)[0] || "Customer"}`,
      });
    } catch (notificationError) {
      console.error("Notification creation failed:", notificationError);
      // Non-blocking error
    }

    return NextResponse.json(
      {
        message: "Order placed successfully",
        order,
        capability: createOrderCapability(order._id),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create order error:", error);
    return NextResponse.json(
      { error: "Failed to create order" },
      { status: 500 },
    );
  }
}
