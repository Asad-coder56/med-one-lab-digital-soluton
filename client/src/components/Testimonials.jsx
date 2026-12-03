import { useEffect, useState } from 'react';
import { Quote, Star, Send, CheckCircle2 } from 'lucide-react';
import { api } from '../usecontext/api.js';
import { useI18n } from '../i18n/index.js';
import { toast } from './Toast.jsx';

export default function Testimonials() {
  const { t } = useI18n();
  const [reviews, setReviews] = useState([]);
  const [form, setForm] = useState({ reviewer_name: '', division: 'lab', rating: 5, comment: '', website: '' });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    api('/reviews')
      .then((d) => {
        const items = Array.isArray(d) ? d : (d?.items || []);
        setReviews(items);
      })
      .catch(() => setReviews([]));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.website) return;
    if (!form.reviewer_name.trim() || !form.comment.trim()) return;
    setSubmitting(true);
    try {
      await api('/reviews', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setSubmitted(true);
      setForm({ reviewer_name: '', division: 'lab', rating: 5, comment: '', website: '' });
      toast('Review submitted! It will appear once approved by our team.', 'success');
    } catch (err) {
      toast(err.message || 'Could not submit review', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section data-reveal className="border-t border-line bg-mist/40 px-4 py-16 sm:py-20">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto max-w-2xl text-center">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-white px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-brand">
            <Star className="size-3.5 fill-gold text-gold" aria-hidden="true" />
            Verified Reviews
          </p>
          <h2 className="mt-3 text-3xl font-bold text-ink sm:text-4xl">
            {t.reviewsTitle || 'What Our Patients & Clients Say'}
          </h2>
        </div>

        {reviews.length > 0 && (
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {reviews.map((rev) => (
              <article key={rev.id} className="flex flex-col justify-between rounded-2xl border border-line bg-white p-6 shadow-sm">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 text-gold" aria-label={`${rev.rating || 5} out of 5 stars`}>
                      {Array.from({ length: rev.rating || 5 }).map((_, idx) => (
                        <Star key={idx} className="size-4 fill-current" aria-hidden="true" />
                      ))}
                    </div>
                    <Quote className="size-5 text-brand/20" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-ink/80">
                    &ldquo;{rev.comment || rev.review_text}&rdquo;
                  </p>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-line pt-3">
                  <p className="text-sm font-bold text-brand">{rev.reviewer_name}</p>
                  <span className="rounded-full bg-mist px-2.5 py-0.5 text-[10px] font-bold uppercase text-brand">
                    {rev.division === 'digital' ? 'Digital Solutions' : 'Diagnostics'}
                  </span>
                </div>
              </article>
            ))}
          </div>
        )}

        {/* Public Review Submission Form */}
        <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-line bg-white p-6 shadow-sm sm:p-7">
          {submitted ? (
            <div role="status" className="flex flex-col items-center gap-2 py-4 text-center">
              <CheckCircle2 className="size-8 text-emerald-600" aria-hidden="true" />
              <p className="text-base font-bold text-brand-dark">Thank you for your feedback!</p>
              <p className="text-xs text-ink/65">Your review has been submitted and is awaiting admin approval.</p>
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="mt-2 text-xs font-bold text-brand underline"
              >
                Submit another review
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="hidden" aria-hidden="true">
                <input
                  type="text"
                  name="website"
                  tabIndex={-1}
                  autoComplete="off"
                  value={form.website}
                  onChange={(e) => setForm((f) => ({ ...f, website: e.target.value }))}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-bold text-brand-dark">Share Your Experience</h3>
                <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setForm((f) => ({ ...f, rating: star }))}
                      aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
                      className="p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={`size-5 ${star <= form.rating ? 'fill-gold text-gold' : 'text-ink/25'}`}
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  type="text"
                  placeholder="Your Name *"
                  value={form.reviewer_name}
                  onChange={(e) => setForm((f) => ({ ...f, reviewer_name: e.target.value }))}
                  className="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                />
                <select
                  value={form.division}
                  onChange={(e) => setForm((f) => ({ ...f, division: e.target.value }))}
                  aria-label="Service division"
                  className="rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
                >
                  <option value="lab">Med One Lab (Diagnostics)</option>
                  <option value="digital">Med One Solutions (IT / Digital)</option>
                </select>
              </div>
              <textarea
                required
                rows={3}
                placeholder="Tell us about your visit or service experience... *"
                value={form.comment}
                onChange={(e) => setForm((f) => ({ ...f, comment: e.target.value }))}
                className="w-full resize-none rounded-xl border border-line bg-paper px-3.5 py-2.5 text-sm text-ink focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/15"
              />
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-bold text-white transition hover:bg-brand-dark disabled:opacity-60"
              >
                <Send className="size-4" aria-hidden="true" />
                {submitting ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
