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
  if (user.plan === 'free') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
        <div className="text-center p-12 bg-white rounded-[2.5rem] shadow-2xl border border-slate-100 max-w-md w-full">
          <div className="w-20 h-20 bg-red-50 text-red-600 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
          </div>
          <h1 className="text-3xl font-black text-slate-900 mb-3">This form is disabled.</h1>
          <p className="text-slate-500 font-bold italic">Please contact the merchant or try again later.</p>
        </div>
      </div>
    );
  }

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