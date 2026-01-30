"use client";

import { useState, useEffect } from "react";
import { getUserData } from "@/lib/userStorage";
import { useSession } from "next-auth/react";
import { useRouter, useParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { compressImage } from "@/lib/compressImage";
import { 
  DndContext, 
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
  useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { 
  Plus, 
  Trash2, 
  GripVertical, 
  Save,
  Settings as SettingsIcon,
  ImageIcon,
  Type,
  AlignLeft,
  List,
  CheckSquare,
  Hash,
  Mail,
  User,
  Phone,
  MapPin,
  X,
  Truck,
  Upload,
  Loader,
  Package
} from "lucide-react";
import ProFeatureLock from "@/components/ProFeatureLock";

const FIELD_TYPES = [
  { type: 'text', label: 'Single Line Text', icon: Type },
  { type: 'textarea', label: 'Paragraph text', icon: AlignLeft },
  { type: 'number', label: 'Number', icon: Hash },
  { type: 'email', label: 'Email', icon: Mail },
  { type: 'name', label: 'Name', icon: User },
  { type: 'phone', label: 'Phone', icon: Phone },
  { type: 'address', label: 'Address', icon: MapPin },
  { type: 'dropdown', label: 'Dropdown', icon: List },
  { type: 'checkbox', label: 'Checkbox', icon: CheckSquare },
  { type: 'number', label: 'Number of Product', icon: Truck },
];

function SortableField({ field, index, updateField, removeField }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: field.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const addOption = () => {
    if (field.pendingOption?.trim()) {
      updateField(index, { 
        options: [...(field.options || []), field.pendingOption.trim()],
        pendingOption: '' 
      });
    }
  };

  const removeOption = (optIndex) => {
    const newOpts = field.options.filter((_, i) => i !== optIndex);
    updateField(index, { options: newOpts });
  };

  return (
    <div ref={setNodeRef} style={style} className="bg-slate-50 rounded-xl border border-slate-200 p-4 mb-3">
      <div className="flex items-start gap-3">
        <div {...attributes} {...listeners} className="mt-2 cursor-move touch-none">
          <GripVertical className="w-5 h-5 text-slate-400 hover:text-slate-600" />
        </div>
        
        <div className="flex-1 space-y-4">
          <div className="flex gap-4">
             <div className="flex-1">
                <label className="text-xs font-semibold text-slate-500 uppercase">Field Label</label>
                <input
                  type="text"
                  value={field.label}
                  onChange={(e) => updateField(index, { label: e.target.value })}
                  className="w-full mt-1 px-3 py-2 bg-white border border-slate-200 rounded-lg text-sm"
                  placeholder="Enter label"
                />
             </div>
             <div>
                <label className="text-xs font-semibold text-slate-500 uppercase">Required</label>
                <div className="mt-2">
                   <label className="inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        checked={field.required} 
                        onChange={(e) => updateField(index, { required: e.target.checked })}
                        className="sr-only peer" 
                      />
                      <div className="relative w-11 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
             </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-400 bg-white px-2 py-1 rounded border border-slate-100 w-fit">
             <span>Type: {field.type.toUpperCase()}</span>
          </div>

          {(field.type === 'dropdown' || field.type === 'checkbox') && (
            <div className="bg-white p-3 rounded-lg border border-slate-200">
               <label className="text-xs font-semibold text-slate-500 uppercase block mb-2">Options</label>
               <div className="space-y-2 mb-2">
                 {field.options?.map((opt, i) => (
                   <div key={i} className="flex items-center gap-2 text-sm bg-slate-50 px-2 py-1 rounded">
                     <span className="flex-1">{opt}</span>
                     <button onClick={() => removeOption(i)} className="text-red-500"><X className="w-3 h-3" /></button>
                   </div>
                 ))}
               </div>
               <div className="flex gap-2">
                 <input 
                   type="text" 
                   value={field.pendingOption || ''}
                   onChange={(e) => updateField(index, { pendingOption: e.target.value })}
                   onBlur={addOption}
                   placeholder="Add option"
                   className="flex-1 px-3 py-1.5 border border-slate-200 rounded text-sm"
                   onKeyDown={(e) => e.key === 'Enter' && addOption()}
                 />
                 <button onClick={addOption} className="bg-slate-100 px-3 rounded text-sm font-medium hover:bg-slate-200">Add</button>
               </div>
            </div>
          )}
        </div>

        <button onClick={() => removeField(index)} className="p-2 text-slate-400 hover:text-red-500 transition-colors">
          <Trash2 className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
}

export default function EditFormPage() {
  const { data: session } = useSession();
  const router = useRouter();
  const params = useParams();
  const formId = params.id;

  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [activeId, setActiveId] = useState(null);
  const [isMounted, setIsMounted] = useState(false);
  const [isPro, setIsPro] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]); // { file, preview }

  const [formData, setFormData] = useState({
    title: '',
    fields: [],
    price: 0,
    productName: '',
    productDescription: '',
    deliveryCharges: { insideCity: 0, outsideCity: 0 },
    images: [],
    settings: {
      paymentMethods: {
        bkash: { enabled: false, number: '' },
        nogod: { enabled: false, number: '' },
        rocket: { enabled: false, number: '' },
        cod: { enabled: true }
      },
      whatsapp: { enabled: false, number: '' },
      invoice: { enabled: false },
      stockLimit: null,
      flashSale: { enabled: false, endDate: null },
      customMessage: '',
      importantNote: 'Our representative will call you within 24 hours to confirm your order. Please ensure to pick up the call, or the order may be cancelled.'
    }
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    setIsMounted(true);
    if (formId) {
      fetchForm();
    }
    const data = getUserData();
    setIsPro(data?.plan === 'pro' || session?.user?.plan === 'pro');
  }, [formId, session]);

  const fetchForm = async () => {
    try {
      const res = await fetch(`/api/forms/${formId}`);
      if (!res.ok) throw new Error('Failed to fetch form');
      const data = await res.json();
      
      // Ensure fields have IDs for DND
      const fieldsWithIds = data.form.fields.map(f => ({
        ...f,
        id: f._id || `field-${Math.random()}` 
      }));

      // Ensure settings structure exists
      const settings = data.form.settings || {};
      const mergedSettings = {
        paymentMethods: {
            bkash: { enabled: false, number: '', ...settings.paymentMethods?.bkash },
            nogod: { enabled: false, number: '', ...settings.paymentMethods?.nogod },
            rocket: { enabled: false, number: '', ...settings.paymentMethods?.rocket },
            cod: { enabled: true, ...settings.paymentMethods?.cod }
        },
        whatsapp: { enabled: false, number: '', ...settings.whatsapp },
        invoice: { enabled: false, ...settings.invoice },
        stockLimit: settings.stockLimit || null,
        flashSale: { enabled: false, endDate: null, ...settings.flashSale },
        customMessage: settings.customMessage || '',
        importantNote: settings.importantNote || 'Our representative will call you within 24 hours to confirm your order. Please ensure to pick up the call, or the order may be cancelled.'
      };

      setFormData({
        ...data.form,
        fields: fieldsWithIds,
        settings: mergedSettings,
        productName: data.form.productName || '',
        productDescription: data.form.productDescription || '',
        deliveryCharges: data.form.deliveryCharges || { insideCity: 0, outsideCity: 0 }
      });

    } catch (error) {
      console.error(error);
      toast.error('Error loading form');
      router.push('/dashboard/form/myforms');
    } finally {
      setInitialLoading(false);
    }
  };


  const handleDragStart = (event) => {
    setActiveId(event.active.id);
  };

  const handleDragEnd = (event) => {
    const { active, over } = event;

    if (active.id !== over.id) {
      setFormData((items) => {
        const oldIndex = items.fields.findIndex((i) => i.id === active.id);
        const newIndex = items.fields.findIndex((i) => i.id === over.id);
        
        return {
          ...items,
          fields: arrayMove(items.fields, oldIndex, newIndex)
        };
      });
    }
    setActiveId(null);
  };

  const addField = (fieldType) => {
    const newField = {
      id: `${fieldType.type}-${Date.now()}`,
      type: fieldType.type,
      label: fieldType.label,
      required: true,
      options: [],
      pendingOption: '',
      order: formData.fields.length
    };
    setFormData({ ...formData, fields: [...formData.fields, newField] });
  };

  const updateField = (index, updates) => {
    setFormData(prev => {
      const newFields = [...prev.fields];
      newFields[index] = { ...newFields[index], ...updates };
      return { ...prev, fields: newFields };
    });
  };

  const removeField = (index) => {
    const newFields = formData.fields.filter((_, i) => i !== index);
    setFormData({ ...formData, fields: newFields });
  };

  const handleImageUpload = (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    const limit = isPro ? 7 : 1;
    const totalCurrent = formData.images.length + selectedFiles.length;
    const availableSlots = limit - totalCurrent;

    if (availableSlots <= 0) {
        toast.error(`You have reached the limit of ${limit} images. ${!isPro ? 'Upgrade to Pro for more.' : ''}`);
        return;
    }

    const filesToAdd = files.slice(0, availableSlots);
    if (files.length > availableSlots) {
        toast.info(`Only ${availableSlots} more images can be added. Others were skipped.`);
    }

    const newFiles = filesToAdd.map(file => ({
      file,
      preview: URL.createObjectURL(file)
    }));

    setSelectedFiles(prev => [...prev, ...newFiles]);
    
    // Reset input
    e.target.value = '';
  };

  const removeImage = (id, isLocal = false) => {
    if (isLocal) {
      setSelectedFiles(prev => {
        const fileToRemove = prev[id];
        if (fileToRemove?.preview) {
          URL.revokeObjectURL(fileToRemove.preview);
        }
        return prev.filter((_, i) => i !== id);
      });
    } else {
      setFormData(prev => ({
         ...prev,
         images: prev.images.filter((_, i) => i !== id)
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Please enter a form title');
      return;
    }

    if (formData.fields.length === 0) {
      toast.error('Please add at least one field');
      return;
    }

    if (formData.images.length === 0 && selectedFiles.length === 0) {
      toast.error('Please upload at least one product image');
      return;
    }

    setLoading(true);

    let uploadedImageUrls = [...formData.images];

    // Upload local files if any
    if (selectedFiles.length > 0) {
      const uploadToast = toast.loading(`Uploading ${selectedFiles.length} images...`);
      try {
        for (const item of selectedFiles) {
          let uploadFile = item.file;
          try {
            uploadFile = await compressImage(item.file, { maxWidth: 1200, quality: 0.7 });
          } catch (err) {
            console.error('Compression failed', err);
          }

          const data = new FormData();
          data.append('file', uploadFile);

          const res = await fetch('/api/upload', {
            method: 'POST',
            body: data
          });
          
          if (!res.ok) throw new Error('One or more images failed to upload');
          const json = await res.json();
          uploadedImageUrls.push(json.url);
        }
        toast.dismiss(uploadToast);
      } catch (error) {
        toast.error(error.message);
        toast.dismiss(uploadToast);
        setLoading(false);
        return;
      }
    }

    // Sanitize fields: flush pending options and assign order
    const orderedFields = formData.fields.map((f, i) => {
      const finalOptions = [...(f.options || [])];
      if (f.pendingOption?.trim()) {
        finalOptions.push(f.pendingOption.trim());
      }
      const { pendingOption, ...rest } = f;
      return { ...rest, options: finalOptions, order: i };
    });

    try {
      const res = await fetch(`/api/forms/${formId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          ...formData, 
          images: uploadedImageUrls,
          fields: orderedFields 
        })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update form');

      toast.success('Form updated successfully!');
      router.push('/dashboard/form/myforms');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  // Move displayName calculation up
  const displayName = isMounted ? (getUserData()?.name || session?.user?.name || 'User') : 'User';

  if (initialLoading) {
      return (
        <div className="flex items-center justify-center min-h-[60vh]">
            <Loader className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      );
  }

  return (
    <div className="max-w-7xl mx-auto pb-20">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 mb-2">Edit Order Form</h1>
        <p className="text-slate-600">Update your form configuration</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-8">
        {/* Main Builder Area */}
        <div className="lg:col-span-2 space-y-6">
          {/* Title */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <label className="block text-sm font-semibold text-slate-700 mb-2">Form Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              placeholder="e.g. Eid Collection 2025 Order Form"
              className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 focus:outline-none font-bold text-lg"
            />
          </div>

          {/* Product Info */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm space-y-4">
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Product Name</label>
              <input
                type="text"
                value={formData.productName}
                onChange={(e) => setFormData({ ...formData, productName: e.target.value })}
                placeholder="e.g. Premium Leather Bag"
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 focus:outline-none font-bold"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">Product Description</label>
              <textarea
                value={formData.productDescription}
                onChange={(e) => setFormData({ ...formData, productDescription: e.target.value })}
                placeholder="Describe your product features, quality, etc."
                className="w-full px-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 focus:outline-none font-medium min-h-[120px]"
              />
            </div>
          </div>

          {/* Product Price */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
            <label className="block text-sm font-semibold text-slate-700 mb-2">Product Price</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-lg">৳</span>
              <input
                type="number"
                value={formData.price || ''}
                onChange={(e) => setFormData({ ...formData, price: e.target.value === '' ? '' : Number(e.target.value) })}
                placeholder="0"
                className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl focus:border-blue-600 focus:outline-none font-bold text-lg"
              />
            </div>
          </div>

          {/* Product Images */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
             <div className="flex items-center justify-between mb-4">
               <h3 className="font-bold text-slate-900">Product Images</h3>
               <span className="text-xs font-medium text-slate-500">
                 {formData.images.length + selectedFiles.length} / {!isMounted ? '...' : (isPro ? 7 : 1)}
               </span>
             </div>
             
             <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {formData.images.map((url, i) => (
                  <div key={`url-${i}`} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm">
                    <img src={url} alt="Product" className="w-full h-full object-cover" />
                    <button 
                      onClick={() => removeImage(i, false)}
                      className="absolute top-2 right-2 bg-red-500/90 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600 shadow-lg backdrop-blur-sm"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}

                {selectedFiles.map((item, i) => (
                  <div key={`local-${i}`} className="relative group aspect-square rounded-xl overflow-hidden border border-slate-200 shadow-sm ring-2 ring-blue-100">
                    <img src={item.preview} alt="Pending upload" className="w-full h-full object-cover" />
                    <div className="absolute inset-0 bg-blue-600/10 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-[10px] bg-blue-600 text-white px-2 py-1 rounded-full font-bold">Pending</span>
                    </div>
                    <button 
                      onClick={() => removeImage(i, true)}
                      className="absolute top-2 right-2 bg-red-500/90 text-white p-1.5 rounded-full opacity-0 group-hover:opacity-100 transition-all hover:bg-red-600 shadow-lg backdrop-blur-sm"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                
                 {/* Upload Button */}
                  {formData.images.length + selectedFiles.length < (!isMounted ? 1 : (isPro ? 7 : 1)) && (
                    <label className="aspect-square rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-all text-slate-400 hover:text-blue-500 bg-slate-50/50">
                       <Upload className="w-6 h-6 mb-1" />
                       <span className="text-xs font-bold">Add Images</span>
                       <input 
                         type="file" 
                         accept="image/*" 
                         multiple
                         className="hidden" 
                         onChange={handleImageUpload}
                       />
                    </label>
                 )}
             </div>
          </div>

          {/* DND Fields */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm min-h-[400px]">
             <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4">Form Fields</h3>
             
             <DndContext 
               sensors={sensors}
               collisionDetection={closestCenter}
               onDragStart={handleDragStart}
               onDragEnd={handleDragEnd}
             >
               <SortableContext 
                 items={formData.fields.map(f => f.id)}
                 strategy={verticalListSortingStrategy}
               >
                 <div className="space-y-3">
                    {formData.fields.map((field, index) => (
                      <SortableField 
                        key={field.id}
                        field={field}
                        index={index}
                        updateField={updateField}
                        removeField={removeField}
                      />
                    ))}
                 </div>
               </SortableContext>
             </DndContext>

             {formData.fields.length === 0 && (
               <div className="text-center py-12 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50">
                 <p className="text-slate-500">No fields added yet. Choose a field type below.</p>
               </div>
             )}

             {/* Field Picker */}
             <div className="mt-8 pt-6 border-t border-slate-100">
               <h4 className="text-sm font-semibold text-slate-900 mb-3">Add Custom Field</h4>
               <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                 {FIELD_TYPES.map((ft) => (
                   <button
                     key={ft.type}
                     onClick={() => addField(ft)}
                     className="flex flex-col items-center justify-center gap-2 p-3 bg-white border border-slate-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all text-sm font-medium text-slate-600 hover:text-blue-700 group"
                   >
                     <ft.icon className="w-5 h-5 text-slate-400 group-hover:text-blue-500" />
                     {ft.label}
                   </button>
                 ))}
               </div>
             </div>
          </div>
        </div>

        {/* Sidebar Settings */}
        <div className="space-y-6">
          {/* Action Card */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm sticky top-6 z-10">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Form Actions</h3>
            <button
                onClick={handleSubmit}
                disabled={loading}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-bold rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg shadow-blue-500/30 disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                {loading ? 'Saving...' : 'Update Form'}
            </button>
            <p className="text-xs text-center mt-3 text-slate-500">
              Changes will be live immediately.
            </p>
          </div>

          {/* Stock Management */}
          {/* Stock Management */}
          <ProFeatureLock
            isPro={isPro}
            featureName="Stock Management"
            description="Track and manage product inventory with automated updates"
          >
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
               <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                 <Package className="w-5 h-5 text-slate-600" /> Stock Management
               </h3>
               <div className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-500 uppercase">Current Stock Level</label>
                    <div className="relative mt-1">
                      <input 
                        type="number"
                        placeholder="Unlimited"
                        value={formData.settings.stockLimit === null ? '' : formData.settings.stockLimit}
                        onChange={(e) => setFormData({
                           ...formData, 
                           settings: { ...formData.settings, stockLimit: e.target.value === '' ? null : Number(e.target.value) }
                        })}
                        className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-blue-600 outline-none font-bold"
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-2">Decreases automatically with each order.</p>
                  </div>
               </div>
            </div>
          </ProFeatureLock>

          {/* Delivery Charges */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
             <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
               <Truck className="w-5 h-5 text-slate-600" /> Delivery Settings
             </h3>
             <div className="space-y-4">
               <div>
                 <label className="text-xs font-semibold text-slate-500 uppercase">Inside City</label>
                 <div className="relative mt-1">
                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
                   <input 
                    type="number"
                    value={formData.deliveryCharges.insideCity === 0 ? '' : formData.deliveryCharges.insideCity}
                    onChange={(e) => setFormData({...formData, deliveryCharges: {...formData.deliveryCharges, insideCity: e.target.value === '' ? 0 : Number(e.target.value)}})}
                    className="w-full pl-8 pr-4 py-2 border border-slate-200 rounded-lg"
                   />
                 </div>
               </div>
               <div>
                 <label className="text-xs font-semibold text-slate-500 uppercase">Outside City</label>
                 <div className="relative mt-1">
                   <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">৳</span>
                   <input 
                    type="number"
                    value={formData.deliveryCharges.outsideCity === 0 ? '' : formData.deliveryCharges.outsideCity}
                    onChange={(e) => setFormData({...formData, deliveryCharges: {...formData.deliveryCharges, outsideCity: e.target.value === '' ? 0 : Number(e.target.value)}})}
                    className="w-full pl-8 pr-4 py-2 border border-slate-200 rounded-lg"
                   />
                 </div>
               </div>
             </div>
          </div>

          {/* Advanced Settings */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm">
             <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
               <SettingsIcon className="w-5 h-5 text-slate-600" /> Advanced
             </h3>
             
             <div className="space-y-4">
                {/* Payment Methods */}
                <div className="border-b border-slate-100 pb-4">
                  <h4 className="text-sm font-bold text-slate-700 mb-2">Payment Methods</h4>
                  <div className="space-y-2">
                    {['bkash', 'nogod', 'rocket'].map(pm => (
                      <div key={pm} className="bg-slate-50 p-2 rounded-lg">
                        <label className="flex items-center gap-2 cursor-pointer mb-2">
                           <input 
                             type="checkbox"
                             checked={formData.settings.paymentMethods[pm]?.enabled}
                             onChange={(e) => setFormData({
                               ...formData, 
                               settings: {
                                 ...formData.settings, 
                                 paymentMethods: {
                                   ...formData.settings.paymentMethods,
                                   [pm]: { ...formData.settings.paymentMethods[pm], enabled: e.target.checked }
                                 }
                               }
                             })}
                             className="rounded border-slate-300 text-blue-600"
                           />
                           <span className="capitalize font-medium text-sm">{pm}</span>
                        </label>
                        {formData.settings.paymentMethods[pm]?.enabled && (
                          <div className="space-y-2 mt-2">
                            <input 
                              type="text" 
                              placeholder={`${pm} Number`}
                              value={formData.settings.paymentMethods[pm].number}
                              onChange={(e) => setFormData({
                                 ...formData, 
                                 settings: {
                                   ...formData.settings, 
                                   paymentMethods: {
                                     ...formData.settings.paymentMethods,
                                     [pm]: { ...formData.settings.paymentMethods[pm], number: e.target.value }
                                   }
                                 }
                               })}
                              className="w-full px-3 py-2 text-sm border border-slate-200 rounded bg-white"
                            />
                            <textarea
                              placeholder={`${pm} Payment Instructions (e.g. Send Money to this number)`}
                              value={formData.settings.paymentMethods[pm].description || ''}
                              onChange={(e) => setFormData({
                                 ...formData, 
                                 settings: {
                                   ...formData.settings, 
                                   paymentMethods: {
                                     ...formData.settings.paymentMethods,
                                     [pm]: { ...formData.settings.paymentMethods[pm], description: e.target.value }
                                   }
                                 }
                               })}
                              className="w-full px-3 py-2 text-sm border border-slate-200 rounded bg-white min-h-[60px]"
                            />
                          </div>
                        )}
                      </div>
                    ))}
                    <label className="flex items-center gap-2 p-2 bg-slate-50 rounded-lg">
                       <input 
                         type="checkbox" 
                         checked={formData.settings.paymentMethods.cod?.enabled}
                         onChange={(e) => setFormData({
                           ...formData, 
                           settings: {
                             ...formData.settings, 
                             paymentMethods: {
                               ...formData.settings.paymentMethods,
                               cod: { enabled: e.target.checked }
                             }
                           }
                         })}
                         className="rounded border-slate-300 text-blue-600" 
                       />
                       <span className="text-sm font-medium">Cash on Delivery</span>
                    </label>
                  </div>
                </div>

                {/* Features */}
                <div className="space-y-3">
                   
                   <label className="flex items-center justify-between cursor-not-allowed opacity-60">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-700">Generate Invoice</span>
                        <span className="text-[10px] text-slate-500 font-bold">Can only be set during creation</span>
                      </div>
                      <div className="relative inline-flex items-center">
                        <input 
                          type="checkbox" 
                          checked={formData.settings.invoice?.enabled}
                          disabled={true}
                          className="sr-only peer" 
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-blue-600"></div>
                      </div>
                   </label>
                   
                    <div className="space-y-2">
                        <label className="block text-sm font-medium text-slate-700">Important Note (Status Page)</label>
                        <textarea 
                            value={formData.settings.importantNote} 
                            onChange={(e) => setFormData({
                                ...formData, 
                                settings: { ...formData.settings, importantNote: e.target.value }
                            })}
                            placeholder="Instructions for the customer after placing an order..."
                            className="w-full px-4 py-3 border border-slate-200 rounded-xl focus:border-blue-600 outline-none font-medium min-h-[100px] text-sm"
                        />
                        <p className="text-[10px] text-slate-400">This note appears on the order status page for customers.</p>
                    </div>

                   <label className="flex items-center justify-between cursor-pointer">
                      <span className="text-sm font-medium text-slate-700">WhatsApp Button</span>
                      <div className="relative inline-flex items-center cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={formData.settings.whatsapp?.enabled}
                          onChange={(e) => setFormData({
                             ...formData, 
                             settings: { ...formData.settings, whatsapp: { ...formData.settings.whatsapp, enabled: e.target.checked } }
                          })}
                          className="sr-only peer" 
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-green-500"></div>
                      </div>
                   </label>
                   {formData.settings.whatsapp?.enabled && (
                      <input 
                        type="text"
                        placeholder="WhatsApp Number (e.g. 88017...)" 
                        value={formData.settings.whatsapp.number}
                        onChange={(e) => setFormData({
                           ...formData, 
                           settings: { ...formData.settings, whatsapp: { ...formData.settings.whatsapp, number: e.target.value } }
                        })}
                        className="w-full px-3 py-2 text-sm border border-slate-200 rounded"
                      />
                   )}
                </div>
             </div>
          </div>
        </div>
      </div>
    </div>
  );
}
