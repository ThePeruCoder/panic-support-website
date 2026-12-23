/**
 * Settings toggle for the opt-in Islamic comfort content (issue #125).
 * The choice stays on this device only — it is not synced or shared.
 */
import { useIslamicComfort } from '../context/IslamicComfortContext';
import { Card } from './ui';

export default function IslamicComfortSettings() {
  const { optedIn, setOptedIn } = useIslamicComfort();

  return (
    <Card>
      <h3 className="mb-1 font-display text-lg text-mist-50">
        Islamic comfort content
      </h3>
      <p className="mb-3 text-sm leading-relaxed text-mist-500">
        Optional Qur’an verses, duas, and reflections for practicing Muslim
        users. This content is hidden unless you turn it on, stays separate
        from the general motivational notes, and is a faith practice — not
        medical treatment or a replacement for professional or emergency help.
        Your choice is kept only on this device and is never shared.
      </p>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-mist-100" id="islamic-comfort-label">
          Show Islamic comfort content
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={optedIn}
          aria-labelledby="islamic-comfort-label"
          onClick={() => setOptedIn(!optedIn)}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border transition-colors ${
            optedIn ? 'border-glow-400 bg-glow-400' : 'border-night-700/60 bg-night-700'
          }`}
        >
          <span
            className={`absolute top-0.5 h-6 w-6 rounded-full bg-night-950 transition-transform ${
              optedIn ? 'translate-x-6' : 'translate-x-0.5'
            }`}
          />
        </button>
      </div>
      <p role="status" className="mt-2 text-xs leading-relaxed text-mist-500">
        {optedIn
          ? 'On — Islamic reflections are visible in the Faith corner and on your dashboard.'
          : 'Off — no Islamic content is shown anywhere in the app.'}
      </p>
    </Card>
  );
}
