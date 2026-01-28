# OrderLink - Full-Stack SaaS Dashboard

A complete order management platform for small businesses in Bangladesh.

## 🚀 Features

### Landing Page
- ✅ Professional, animated, colorful UI
- ✅ Hero section with dashboard preview
- ✅ Features, Steps, Pricing sections
- ✅ Testimonials, Stats Counter, FAQ
- ✅ Fully responsive design

### Dashboard
- ✅ Authentication (Login/Signup)
- ✅ Protected routes with NextAuth
- ✅ Responsive sidebar navigation
- ✅ Analytics dashboard with stats
- ✅ Form builder with drag-and-drop fields
- ✅ Order management with filtering
- ✅ Settings and profile management
- ✅ Upgrade to Pro page

### Form Builder
- ✅ Dynamic field creation
- ✅ Delivery charge settings
- ✅ Payment methods (Bkash, Nogod, Rocket, COD)
- ✅ WhatsApp integration
- ✅ Invoice generation option
- ✅ Plan-based limits (Free: 1 image, Pro: 10 images)

### Order System
- ✅ Public order forms with custom slug
- ✅ Order tracking and status updates
- ✅ Filtering by form and status
- ✅ Customer data management

## 📦 Tech Stack

- **Frontend**: Next.js 15+ (App Router), React, JavaScript
- **Styling**: Tailwind CSS
- **Animations**: Framer Motion
- **Database**: MongoDB with Mongoose
- **Authentication**: NextAuth.js
- **Icons**: Lucide React
- **Charts**: Recharts

## 🛠️ Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Setup MongoDB

Make sure MongoDB is installed and running locally:

```bash
# Start MongoDB
mongod --dbpath=path/to/your/data/directory
```

### 3. Environment Variables

Create a `.env.local` file in the root directory:

```env
MONGODB_URI=mongodb://localhost:27017/OrderShohoz
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-secret-key-here

# Cloudinary (optional, for later)
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

Generate a secret for NEXTAUTH_SECRET:
```bash
openssl rand -base64 32
```

### 4. Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## 📁 Project Structure

```
app/
├── (public)/
│   ├── page.js           # Landing page
│   └── order/[slug]/     # Public order forms
├── login/                # Login page
├── signup/               # Signup page
├── dashboard/            # Protected dashboard
│   ├── page.js          # Analytics home
│   ├── form/
│   │   ├── create/      # Form builder
│   │   └── myforms/     # Forms list
│   ├── orders/          # Orders management
│   ├── upgrade/         # Upgrade to Pro
│   └── settings/        # User settings
└── api/
    ├── auth/            # NextAuth
    ├── signup/          # User registration
    ├── forms/           # Form CRUD
    └── orders/          # Order CRUD

components/
├── dashboard/
│   ├── Sidebar.js       # Navigation sidebar
│   └── DashboardHeader.js # Header with user menu
├── Navbar.js            # Landing page navbar
├── Hero.js              # Hero section
├── Features.js          # Features grid
└── ... (other landing components)

models/
├── User.js              # User schema
├── Form.js              # Form schema
└── Order.js             # Order schema
```

## 🎯 User Flow

### 1. SignUp & Login
- Visit `/signup` to create account
- Login at `/login`
- Redirects to `/dashboard`

### 2. Create Order Form
- Go to `/dashboard/form/create`
- Add form fields, delivery charges
- Configure payment methods
- Save form (generates unique slug)

### 3. Share Form
- Copy public link from "My Forms"
- Share with customers
- Example: `/order/your-product-form`

### 4. Receive Orders
- Customers fill public form
- Orders appear in `/dashboard/orders`
- Update status (Pending → Confirmed → Delivered)

### 5. Upgrade to Pro
- Visit `/dashboard/upgrade`
- Submit Bkash payment details
- Admin manually approves

## 🔐 Plan Limits

### Free Plan
- 2 forms maximum
- 50 orders per month
- 1 image per product
- Basic features

### Pro Plan (৳499/month)
- Unlimited forms
- Unlimited orders
- 10 images per product
- Custom branding
- Priority support
- Advanced analytics

## 🚧 Coming Soon

- [ ] Cloudinary image upload integration
- [ ] Invoice PDF generation
- [ ] Real-time order notifications
- [ ] Advanced analytics charts
- [ ] Dark mode toggle
- [ ] Email notifications
- [ ] Form analytics
- [ ] Custom domain support

## 📝 API Endpoints

### Authentication
- `POST /api/signup` - Create account
- `POST /api/auth/signin` - Login
- `POST /api/auth/signout` - Logout

### Forms
- `GET /api/forms` - List user forms
- `POST /api/forms` - Create form
- `PUT /api/forms/[id]` - Update form
- `DELETE /api/forms/[id]` - Delete form

### Orders
- `GET /api/orders` - List orders (with filters)
- `POST /api/orders` - Create order
- `PUT /api/orders/[id]` - Update order status

## 🧪 Testing

1. **Create Account**: Visit `/signup`
2. **Login**: Visit `/login`
3. **Create Form**: Dashboard → Create Form
4. **Test Public Form**: Copy link from My Forms
5. **Submit Order**: Fill public form
6. **Manage Orders**: Check dashboard orders page

## 📄 License

MIT

## 👨‍💻 Developer

Built with ❤️ for Bangladeshi small businesses

