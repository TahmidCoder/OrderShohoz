import dbConnect from '@/lib/mongodb';
import Form from '@/models/Form';
import User from '@/models/User';
import PublicOrderForm from './PublicOrderForm';

export async function generateMetadata({ params }) {
  const { shopName, formSlug } = await params;
  
  await dbConnect();
  const user = await User.findOne({ shopName: shopName.toLowerCase() });
  if (!user) return { title: 'Shop Not Found' };

  const form = await Form.findOne({ slug: formSlug, userId: user._id }).lean();
  
  if (!form) {
    return {
      title: 'Form Not Found',
    };
  }

  return {
    title: `${form.title} - ${user.branding?.businessName || user.name}`,
    description: `Place your order for ${form.productName || form.title}`,
  };
}

export default async function OrderPage({ params }) {
  const { shopName, formSlug } = await params;
  
  await dbConnect();
  const user = await User.findOne({ shopName: shopName.toLowerCase() }).lean();
  
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Shop Not Found</h1>
          <p className="text-slate-600">The shop you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  // Check if forms are disabled (Plan based) 
  // Free users are now allowed to have 1 public form.
  // We've enforced the 1-form limit at creation time.

  const form = await Form.findOne({ slug: formSlug, userId: user._id }).lean();

  if (!form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-slate-900 mb-4">Form Not Found</h1>
          <p className="text-slate-600">The form you're looking for doesn't exist.</p>
        </div>
      </div>
    );
  }

  // Convert MongoDB documents to plain objects
  const formData = JSON.parse(JSON.stringify(form));
  const userData = JSON.parse(JSON.stringify(user));

  return <PublicOrderForm form={formData} user={userData} />;
}