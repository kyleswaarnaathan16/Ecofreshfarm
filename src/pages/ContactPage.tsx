import { useState } from 'react';
import { useToast } from '@/components/Toast';
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react';

export function ContactPage() {
  const { show } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.email || !form.message) {
      show('Please fill in all required fields', 'error');
      return;
    }
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      show('Message sent! We will get back to you soon.', 'success');
      setForm({ name: '', email: '', subject: '', message: '' });
    }, 800);
  };

  return (
    <div>
      <section className="bg-gradient-to-br from-primary-800 to-primary-600 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h1 className="font-display text-4xl font-bold mb-4">Contact Us</h1>
          <p className="text-primary-100 text-lg max-w-2xl">Have questions about our products, delivery, or farming practices? We'd love to hear from you.</p>
        </div>
      </section>

      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div>
            <h2 className="font-display text-2xl font-bold text-gray-900 mb-6">Get in Touch</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0"><MapPin /></div>
                <div><p className="font-medium text-gray-900">Address</p><p className="text-sm text-gray-600">Dubai Investment Park, Dubai, UAE</p></div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0"><Phone /></div>
                <div><p className="font-medium text-gray-900">Phone</p><p className="text-sm text-gray-600">+971 4 123 4567</p></div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0"><Mail /></div>
                <div><p className="font-medium text-gray-900">Email</p><p className="text-sm text-gray-600">info@ecofresh.ae</p></div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center flex-shrink-0"><Clock /></div>
                <div><p className="font-medium text-gray-900">Hours</p><p className="text-sm text-gray-600">Sun - Thu: 8:00 AM - 8:00 PM<br />Fri - Sat: 9:00 AM - 6:00 PM</p></div>
              </div>
            </div>
          </div>

          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-gray-900 mb-4">Send a Message</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div><label className="label">Name *</label><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="input" placeholder="Your name" /></div>
              <div><label className="label">Email *</label><input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="input" placeholder="Your email" /></div>
              <div><label className="label">Subject</label><input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} className="input" placeholder="Subject" /></div>
              <div><label className="label">Message *</label><textarea value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="input min-h-[120px] resize-y" placeholder="Your message" /></div>
              <button type="submit" disabled={submitting} className="btn-primary w-full"><Send className="w-4 h-4" /> {submitting ? 'Sending...' : 'Send Message'}</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}
