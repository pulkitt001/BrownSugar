import Link from 'next/link';
import { Facebook, Twitter, Instagram, Linkedin, Youtube } from 'lucide-react';

// Links mapped from the site footer (components/Footer.tsx).
// Where the footer has no specific profile, fall back to {root}/brownsugarskincare.
const socials = [
  { name: 'Facebook', href: 'https://facebook.com/brownsugarskincare', Icon: Facebook },
  { name: 'Twitter', href: 'https://twitter.com/brownsugarskincare', Icon: Twitter },
  { name: 'Instagram', href: 'https://instagram.com/brownsugarskincare_', Icon: Instagram },
  { name: 'YouTube', href: 'https://youtube.com/@brownsugarskincare?si=FlUbjVmVTVUrj7ap', Icon: Youtube },
  { name: 'LinkedIn', href: 'https://linkedin.com/brownsugarskincare', Icon: Linkedin },
];

export default function BlogsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-white">
      {/* Minimal blog header — logo only (main navbar is hidden on /blogs) */}
      <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 md:h-20 flex items-center justify-center relative">
          <Link href="/" className="flex items-center" aria-label="Brownsugar home">
            <img
              src="/BS_assets/BS_LOGO.PNG"
              alt="Brownsugar"
              className="h-10 md:h-14 w-auto object-contain"
            />
          </Link>

          <div className="absolute right-4 sm:right-6 lg:right-8 hidden sm:flex items-center gap-4">
            {socials.map(({ name, href, Icon }) => (
              <a
                key={name}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={name}
                className="text-gray-400 hover:text-amber-900 transition-colors"
              >
                <Icon size={18} />
              </a>
            ))}
          </div>
        </div>
      </header>

      {children}
    </div>
  );
}
