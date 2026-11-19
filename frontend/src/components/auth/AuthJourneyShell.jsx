import { AuthAmbientBackground } from './AuthVisuals';
import { LOGIN_GALLERY, LoginVisualPanel } from './LoginCinematic';

const slide = (id, eyebrow, headline, description, steps, quote, image) => ({
  id,
  eyebrow,
  headline,
  description,
  steps,
  quote,
  image,
});

export const AUTH_JOURNEY_SLIDES = {
  register: [
    slide(
      'register-begin',
      'Begin something real',
      ['Your story starts', 'right here.'],
      'Create your space, meet people who value the same things, and let the next chapter unfold naturally.',
      ['A profile that feels like you', 'People who value honesty', 'Conversations with room to grow'],
      'Every great connection starts with a first hello.',
      LOGIN_GALLERY[1],
    ),
    slide(
      'register-belong',
      'A place to belong',
      ['Find your people,', 'find your rhythm.'],
      'From friendship to romance, meaningful connection begins when you feel free to be yourself.',
      ['Share what you love', 'Discover shared intentions', 'Move at your own pace'],
      'Belonging looks different for everyone. There is room for your version here.',
      LOGIN_GALLERY[2],
    ),
    slide(
      'register-safe',
      'Built with care',
      ['A warm welcome,', 'a safer space.'],
      'Thoughtful verification and people-first design help every introduction feel more considered.',
      ['Verified, real members', 'Private by default', 'Support when you need it'],
      'Trust is the quiet foundation of every good connection.',
      LOGIN_GALLERY[3],
    ),
  ],
  signup: [
    slide(
      'signup-personal',
      'Make it yours',
      ['One profile,', 'many possibilities.'],
      'Whether you are here for friendship, love, or something still unfolding, start with the person you already are.',
      ['Choose your intention', 'Show your personality', 'Meet with intention'],
      'The best introductions begin with something true.',
      LOGIN_GALLERY[4],
    ),
    slide(
      'signup-partner',
      'For partners too',
      ['Build something', 'worth sharing.'],
      'Providers and organisations can create a trusted presence and bring experiences to the ROAD.rw community.',
      ['Create a partner profile', 'Reach the right people', 'Grow with confidence'],
      'Good experiences bring people together.',
      LOGIN_GALLERY[5],
    ),
  ],
  verify: [
    slide(
      'verify-trust',
      'A small step',
      ['Let’s make it', 'official.'],
      'A quick verification keeps the community real, personal, and safer for everyone who shows up.',
      ['One short code', 'A few quiet seconds', 'Then you are in'],
      'Trust makes room for better conversations.',
      LOGIN_GALLERY[0],
    ),
    slide(
      'verify-welcome',
      'Almost there',
      ['Your people', 'are waiting.'],
      'Once your identity is confirmed, your profile journey begins and the community opens up.',
      ['Confirm your details', 'Build your story', 'Step into Discover'],
      'The best part is just around the corner.',
      LOGIN_GALLERY[1],
    ),
  ],
  recover: [
    slide(
      'recover-calm',
      'We have you',
      ['Let’s get you', 'back inside.'],
      'A fresh link or short code is all it takes. Your conversations and connections are still right where you left them.',
      ['Check your inbox', 'Follow the secure link', 'Choose a new password'],
      'A pause is never the end of a story.',
      LOGIN_GALLERY[2],
    ),
    slide(
      'recover-return',
      'Welcome back',
      ['The road is', 'still yours.'],
      'Resetting your password is quick, private, and designed to get you back to the people who matter.',
      ['Secure recovery', 'Clear next steps', 'Back to your community'],
      'Coming back can be the bravest part.',
      LOGIN_GALLERY[5],
    ),
  ],
  password: [
    slide(
      'password-fresh',
      'A fresh start',
      ['New password,', 'same warm welcome.'],
      'Choose something strong and memorable. We will handle the rest and return you to your space.',
      ['Strong and simple', 'Private by design', 'One smooth transition'],
      'Security should feel calm, never complicated.',
      LOGIN_GALLERY[3],
    ),
  ],
  setup: [
    slide(
      'setup-photos',
      'Your first impression',
      ['Let them meet', 'the real you.'],
      'A clear, welcoming photo helps people start with warmth instead of wonder.',
      ['Show your face', 'Keep it honest', 'Pick a moment with light'],
      'Real photographs invite real conversations.',
      LOGIN_GALLERY[0],
    ),
    slide(
      'setup-personal',
      'The little details',
      ['Small truths', 'bring you closer.'],
      'Thoughtful details make it easier for the right people to recognise you.',
      ['Share your story', 'Name what matters', 'Keep it comfortable'],
      'Specificity is a kind of honesty.',
      LOGIN_GALLERY[1],
    ),
    slide(
      'setup-interests',
      'What lights you up',
      ['Passion is', 'a beautiful bridge.'],
      'Interests turn a blank profile into a conversation worth starting.',
      ['Pick what you love', 'Mix familiar and new', 'Be curious'],
      'Shared interests are the easiest hello.',
      LOGIN_GALLERY[2],
    ),
    slide(
      'setup-preferences',
      'Your intention',
      ['Meet on', 'your terms.'],
      'Your preferences help us make introductions that feel considered rather than random.',
      ['Be clear', 'Be kind', 'Stay open'],
      'Clarity makes connection easier.',
      LOGIN_GALLERY[4],
    ),
    slide(
      'setup-languages',
      'Every voice',
      ['Connect in', 'your language.'],
      'Language is more than words. It is warmth, rhythm, and a feeling of home.',
      ['Add what you speak', 'Reach more people', 'Keep it personal'],
      'A familiar language can make a new place feel closer.',
      LOGIN_GALLERY[5],
    ),
    slide(
      'setup-review',
      'Ready for you',
      ['One last look,', 'then welcome in.'],
      'Review your story, make any final changes, and step into a community built for real connection.',
      ['Check your details', 'Polish what you love', 'Meet your people'],
      'You are more ready than you think.',
      LOGIN_GALLERY[3],
    ),
  ],
};

export function AuthJourneyShell({
  children,
  journey = 'register',
  ariaLabel = 'ROAD.rw',
  slides,
  gallery = LOGIN_GALLERY,
  className = '',
  cardClassName = '',
  contentClassName = '',
  single = false,
  visualProps = {},
}) {
  const effectiveSlides = slides?.length ? slides : AUTH_JOURNEY_SLIDES[journey] || AUTH_JOURNEY_SLIDES.register;

  return (
    <div className={`au-page aj-page aj--${journey}${single ? ' aj--single' : ''}${className ? ` ${className}` : ''}`} role="main" aria-label={ariaLabel}>
      <AuthAmbientBackground />
      <main className={`au-shell aj-shell${single ? ' aj-shell--single' : ''}`}>
        {!single && <LoginVisualPanel slides={effectiveSlides} gallery={gallery} {...visualProps} />}
        <section className="au-form-wrap aj-form-wrap">
          <div className={`au-card aj-card${cardClassName ? ` ${cardClassName}` : ''}`}>
            <div className="aj-card-shine" aria-hidden="true" />
            <div className={`aj-card-content${contentClassName ? ` ${contentClassName}` : ''}`}>{children}</div>
          </div>
        </section>
      </main>
    </div>
  );
}
