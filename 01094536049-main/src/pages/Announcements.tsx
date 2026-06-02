import React, { useState, useEffect } from 'react';
import { 
  Megaphone, Plus, Bell, 
  MessageSquare, Eye, Trash2,
  Sparkles, Loader2, X
} from 'lucide-react';
import { useUIStore } from '../store/uiStore';
import { useAuthStore } from '../store/authStore';
import { collection, onSnapshot, addDoc, deleteDoc, doc, serverTimestamp, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { logActivity, ActivityType } from '../services/activityService';

interface Announcement {
  id: string;
  title: string;
  titleAr: string;
  category: string;
  priority: 'high' | 'medium' | 'low';
  content: string;
  createdAt: any;
  createdBy: string;
}

const Announcements = () => {
  const { isRTL } = useUIStore();
  const { user } = useAuthStore();
  const [news, setNews] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    title: '', titleAr: '', category: 'General', priority: 'medium' as 'high' | 'medium' | 'low', content: '',
  });

  useEffect(() => {
    const q = query(collection(db, 'announcements'), orderBy('createdAt', 'desc'));
    const unsub = onSnapshot(q, snap => {
      setNews(snap.docs.map(d => ({ id: d.id, ...d.data() } as Announcement)));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, []);

  const handleAdd = async () => {
    if (!formData.title.trim()) return;
    try {
      await addDoc(collection(db, 'announcements'), {
        ...formData,
        createdAt: serverTimestamp(),
        createdBy: user?.displayName || 'Admin',
      });
      if (user) logActivity(user as any, 'CREATE_ANNOUNCEMENT', `Created: ${formData.title}`, ActivityType.CREATE, 'announcements');
      setFormData({ title: '', titleAr: '', category: 'General', priority: 'medium', content: '' });
      setIsModalOpen(false);
    } catch (err) { console.error(err); }
  };

  const handleDelete = async (id: string, title: string) => {
    if (!window.confirm(isRTL ? 'هل أنت متأكد من الحذف؟' : 'Are you sure you want to delete?')) return;
    try {
      await deleteDoc(doc(db, 'announcements', id));
      if (user) logActivity(user as any, 'DELETE_ANNOUNCEMENT', `Deleted: ${title}`, ActivityType.DELETE, 'announcements');
    } catch (err) { console.error(err); }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-indigo-950 tracking-tighter uppercase italic">
            {isRTL ? 'الإعلانات والتعاميم' : 'Company News & Hub'}
          </h1>
          <p className="text-gray-500 font-bold text-sm mt-1">
            {isRTL ? 'التواصل الداخلي وإعلانات الشركة الهامة' : 'Internal communication and important company announcements'}
          </p>
        </div>
        <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white rounded-4xl font-bold shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">
          <Plus className="w-5 h-5" />
          <span>{isRTL ? 'إعلان جديد' : 'New Post'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <div className="lg:col-span-3 space-y-6">
          {loading ? (
            <div className="flex items-center justify-center py-20"><Loader2 className="w-8 h-8 animate-spin text-indigo-500" /></div>
          ) : news.length === 0 ? (
            <div className="text-center py-20 text-gray-400 font-bold">{isRTL ? 'لا توجد إعلانات بعد' : 'No announcements yet'}</div>
          ) : news.map((item) => (
            <div key={item.id} className="bg-white/60 backdrop-blur-xl rounded-6xl border border-white/80 p-8 shadow-2xl shadow-indigo-100/10 group hover:shadow-indigo-200/20 transition-all overflow-hidden relative">
              {item.priority === 'high' && (
                <div className="absolute top-0 right-0 py-2 px-12 bg-rose-500 text-white text-[10px] font-black uppercase tracking-widest rotate-45 translate-x-10 -translate-y-2">URGENT</div>
              )}
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${item.category === 'Policy' ? 'bg-indigo-50 text-indigo-600' : 'bg-amber-50 text-amber-600'}`}>
                    <Megaphone className="w-7 h-7" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                      {isRTL ? item.titleAr || item.title : item.title}
                    </h3>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {item.createdAt?.toDate ? item.createdAt.toDate().toLocaleDateString() : ''}
                      </span>
                      <div className="w-1 h-1 rounded-full bg-slate-200"></div>
                      <span className="text-[10px] font-black text-indigo-500 uppercase tracking-widest">{item.category}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-2 hover:bg-slate-50 text-slate-400 rounded-xl transition-all"><Eye className="w-5 h-5" /></button>
                  <button onClick={() => handleDelete(item.id, item.title)} className="p-2 hover:bg-rose-50 text-rose-400 rounded-xl transition-all"><Trash2 className="w-5 h-5" /></button>
                </div>
              </div>
              <p className="text-slate-600 leading-relaxed font-medium mb-8">{item.content}</p>
              <div className="flex items-center justify-between pt-6 border-t border-white/40">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{isRTL ? `بواسطة: ${item.createdBy}` : `By: ${item.createdBy}`}</span>
                <button className="flex items-center gap-2 px-6 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-bold text-xs hover:bg-indigo-600 hover:text-white transition-all">
                  <MessageSquare className="w-4 h-4" />
                  <span>{isRTL ? 'إضافة تعليق' : 'Add Comment'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="space-y-6">
          <div className="bg-linear-to-br from-indigo-600 to-purple-700 rounded-5xl p-8 text-white shadow-2xl shadow-indigo-200">
            <Sparkles className="w-10 h-10 mb-4 text-indigo-200" />
            <h3 className="text-xl font-bold mb-2">{isRTL ? 'إجمالي الإعلانات' : 'Total Posts'}</h3>
            <div className="text-4xl font-black italic mb-4">{news.length}</div>
            <p className="text-indigo-100 text-xs leading-relaxed font-bold">
              {isRTL ? 'إعلان منشور حتى الآن' : 'announcements published so far'}
            </p>
          </div>
          <div className="bg-white/60 backdrop-blur-xl rounded-5xl p-8 border border-white/80 shadow-2xl shadow-indigo-100/20">
            <h4 className="font-bold text-slate-900 mb-6 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              <span>{isRTL ? 'حسب الأولوية' : 'By Priority'}</span>
            </h4>
            <div className="space-y-3">
              {(['high', 'medium', 'low'] as const).map(p => (
                <div key={p} className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-700 capitalize">{p}</span>
                  <span className={`text-xs font-black px-2 py-0.5 rounded-full ${p === 'high' ? 'bg-rose-100 text-rose-600' : p === 'medium' ? 'bg-amber-100 text-amber-600' : 'bg-green-100 text-green-600'}`}>
                    {news.filter(n => n.priority === p).length}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="bg-white rounded-4xl shadow-2xl w-full max-w-lg p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-black text-slate-900">{isRTL ? 'إعلان جديد' : 'New Announcement'}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-4">
              <input value={formData.title} onChange={e => setFormData(p => ({...p, title: e.target.value}))} placeholder={isRTL ? 'العنوان (إنجليزي)' : 'Title (English)'} className="w-full px-4 py-3 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:border-indigo-400" />
              <input value={formData.titleAr} onChange={e => setFormData(p => ({...p, titleAr: e.target.value}))} placeholder="العنوان (عربي)" className="w-full px-4 py-3 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:border-indigo-400 text-right" dir="rtl" />
              <div className="flex gap-3">
                <select value={formData.category} onChange={e => setFormData(p => ({...p, category: e.target.value}))} className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:border-indigo-400">
                  {['General', 'Policy', 'Team', 'Events', 'Urgent'].map(c => <option key={c}>{c}</option>)}
                </select>
                <select value={formData.priority} onChange={e => setFormData(p => ({...p, priority: e.target.value as any}))} className="flex-1 px-4 py-3 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:border-indigo-400">
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <textarea value={formData.content} onChange={e => setFormData(p => ({...p, content: e.target.value}))} placeholder={isRTL ? 'محتوى الإعلان' : 'Announcement content'} rows={4} className="w-full px-4 py-3 border border-slate-200 rounded-2xl font-medium focus:outline-none focus:border-indigo-400 resize-none" />
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={handleAdd} className="flex-1 py-3 bg-indigo-600 text-white rounded-2xl font-bold hover:bg-indigo-700 transition-all">{isRTL ? 'نشر' : 'Publish'}</button>
              <button onClick={() => setIsModalOpen(false)} className="flex-1 py-3 bg-slate-100 text-slate-700 rounded-2xl font-bold hover:bg-slate-200 transition-all">{isRTL ? 'إلغاء' : 'Cancel'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Announcements;
