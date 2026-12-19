import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import User from '@/models/User';
import Product from '@/models/Product';
import PublicOrderForm from './PublicOrderForm';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function generateMetadata({ params }) {
  const { shopName, formSlug } = await params;
  
  await dbConnect();
  const user = await User.findOne({
    shopName: new RegExp(`^${shopName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  });
  if (!user) return { title: 'Shop Not Found' };

  const form = await Form.findOne({
    slug: new RegExp(`^${formSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    userId: user._id,
  }).lean();
  
  if (!form) {
    return {
      title: 'Form Not Found',
    };
  }

  return {
    title: `${form.title} - ${user.branding?.businessName || user.name}`,
    description: `Place your order for ${form.title}`,
  };
}

export default async function OrderPage({ params }) {
  const { shopName, formSlug } = await params;
  
  await dbConnect();
  const user = await User.findOne({
    shopName: new RegExp(`^${shopName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
  }).lean();
  
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Shop Not Found</h1>
          <p className="text-slate-600">The shop you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    );
  }

  // Check if forms are disabled (Plan based) 
  // Free users are now allowed to have 1 public form.
  // We've enforced the 1-form limit at creation time.

  const form = await Form.findOne({
    slug: new RegExp(`^${formSlug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    userId: user._id,
  }).lean();

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Form Not Found</h1>
          <p className="text-slate-600">The form you&apos;re looking for doesn&apos;t exist.</p>
        </div>
      </div>
    );
  }

  // Check if form is disabled
  if (form.isEnabled === false) {
    const { AlertCircle } = await import('lucide-react');
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-10 text-center shadow-2xl border border-slate-200">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-red-600" />
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-4">Form Disabled</h1>
          <p className="text-slate-600 mb-6">
            This form is currently disabled for some reason.
          </p>
        </div>
      </div>
    );
  }

  const liveProduct = form.productId
    ? await Product.findOne({ _id: form.productId, userId: user._id }).lean()
    : null;
  const formData = JSON.parse(JSON.stringify({
    ...form,
    ...(liveProduct ? {
      productName: liveProduct.name,
      productDescription: liveProduct.description,
      price: liveProduct.price,
      images: liveProduct.images || [],
      videoUrl: liveProduct.videoUrl || '',
      publicVariants: (liveProduct.variants || []).filter((variant) => !variant.isPrivate),
    } : {}),
  }));
  const now = Date.now();
  const trialActive = Boolean(user.trialExpiresAt && new Date(user.trialExpiresAt).getTime() > now);
  const paidActive = Boolean(
    user.plan === 'pro' &&
    user.planExpiresAt &&
    new Date(user.planExpiresAt).getTime() > now
  );
  const userData = JSON.parse(JSON.stringify({
    ...user,
    plan: trialActive || paidActive ? 'pro' : user.plan,
  }));

  return <PublicOrderForm form={formData} user={userData} />;
}