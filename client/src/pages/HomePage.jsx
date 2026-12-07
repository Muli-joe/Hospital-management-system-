
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import DepartmentCard from '../components/DepartmentCard';
import { useAuth } from '../context/AuthContext';
import { getDepartments } from '../api/departments';
import { asList } from '../utils/domain';

const AI_PROMPTS = [
  'Which department handles a persistent cough?',
  'Help me organise my symptoms before the chat',
  'What should I prepare before my consultation?',
];

const SERVICES = [
  {
    number: '01',
    title: 'Online consultations',
    description:
      'Connect with a doctor remotely, share your symptoms and receive professional guidance.',
    icon: 'consultation',
  },
  {
    number: '02',
    title: 'Digital prescriptions',
    description:
      'Access verified prescriptions online and keep your consultation records organised.',
    icon: 'prescription',
  },
  {
    number: '03',
    title: 'Secure payments',
    description:
      'Manage consultation fees through the hospital payment process before your doctor review.',
    icon: 'payment',
  },
];

function Icon({ name, className = 'h-6 w-6' }) {
  const paths = {
    consultation: (
      <>
        <path d="M8 10h8M8 14h5" />
        <path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H7l-4 2v-6.5A7.5 7.5 0 1 1 20 11.5Z" />
      </>
    ),
    prescription: (
      <>
        <path d="M8 3h6l5 5v13H8a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Z" />
        <path d="M14 3v5h5M9 13h7M9 17h5" />
      </>
    ),
    payment: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M3 10h18M7 15h4" />
      </>
    ),
    shield: (
      <path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" />
    ),
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-4-4" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" />
        <path d="m19 15 .9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15Z" />
      </>
    ),
    clock: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    alert: (
      <>
        <path d="M12 9v4m0 4h.01" />
        <path d="M10.3 3.9 2.6 17.2A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z" />
      </>
    ),
  };

  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {paths[name]}
    </svg>
  );
}

function MedicalIllustration() {
  return (
    <div className="hero-visual" aria-label="Illustration representing online healthcare">
      <div className="hero-visual-glow" />

      <div className="hero-orbit hero-orbit-one" />
      <div className="hero-orbit hero-orbit-two" />

      <div className="hero-medical-cross">
        <span />
        <span />
      </div>

      <div className="hero-doctor-card">
        <div className="doctor-illustration">
          <div className="doctor-hair" />
          <div className="doctor-face">
            <span className="doctor-eye doctor-eye-left" />
            <span className="doctor-eye doctor-eye-right" />
            <span className="doctor-smile" />
          </div>
          <div className="doctor-neck" />
          <div className="doctor-coat">
            <span className="doctor-shirt" />
            <span className="doctor-coat-line" />
            <span className="doctor-stethoscope" />
          </div>
        </div>
        <div className="doctor-card-caption">
          <span className="doctor-status-dot" />
          <span>Professional care, connected</span>
        </div>
      </div>

      <div className="floating-care-card floating-care-top">
        <span className="floating-icon">
          <Icon name="shield" className="h-5 w-5" />
        </span>
        <span>
          <strong>Care you can trust</strong>
          <small>Patient-focused support</small>
        </span>
      </div>

      <div className="floating-care-card floating-care-bottom">
        <span className="floating-icon floating-icon-teal">
          <Icon name="consultation" className="h-5 w-5" />
        </span>
        <span>
          <strong>Online consultation</strong>
          <small>Connect with your doctor</small>
        </span>
        <span className="floating-check">
          <Icon name="check" className="h-4 w-4" />
        </span>
      </div>

      <div className="hero-decoration-dot hero-decoration-dot-one" />
      <div className="hero-decoration-dot hero-decoration-dot-two" />
    </div>
  );
}

function SectionHeading({ eyebrow, title, description, centered = false }) {
  return (
    <div className={centered ? 'section-heading text-center' : 'section-heading'}>
      <span className="section-eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  );
}

function DepartmentSkeleton() {
  return (
    <div className="department-skeleton">
      <div className="skeleton-heading">
        <span />
        <div>
          <span />
          <span />
        </div>
      </div>
      <span className="skeleton-line" />
      <span className="skeleton-button" />
    </div>
  );
}

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  const [departments, setDepartments] = useState([]);
  const [notice, setNotice] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');

  const loadDepartments = useCallback(async () => {
    setIsLoading(true);
    setError('');

    try {
      const { data, notice: fallbackNotice } = await getDepartments();
      setDepartments(asList(data, 'departments'));
      setNotice(fallbackNotice);
    } catch (err) {
      setError(
        err?.message ||
          'We could not load hospital departments. Please try again.',
      );
      setDepartments([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDepartments();
  }, [loadDepartments]);

  const filteredDepartments = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return departments;

    return departments.filter((dept) => {
      const haystack = [
        dept.name,
        dept.description,
        ...(dept.services || []),
        ...(dept.doctors || []).map(
          (doctor) => `${doctor.name} ${doctor.specialization || ''}`,
        ),
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(term);
    });
  }, [departments, query]);

  const openAiHelper = (prompt) => {
    window.dispatchEvent(
      new CustomEvent('ai-helper:toggle', { detail: { prompt } }),
    );
  };

  const totalDoctors = departments.reduce(
    (sum, department) => sum + (department.doctors?.length || 0),
    0,
  );

  return (
    <div className="hospital-home">
      {/* Hero */}
      <section className="premium-hero">
        <div className="hero-background-shape hero-background-shape-one" />
        <div className="hero-background-shape hero-background-shape-two" />

        <div className="premium-container hero-layout">
          <div className="hero-copy">
            <div className="hero-kicker">
              <span className="hero-kicker-icon">
                <Icon name="shield" className="h-4 w-4" />
              </span>
              MedConnect Hospital
            </div>

            <h1>
              Better healthcare.
              <span>Closer to you.</span>
            </h1>

            <p className="hero-description">
              Your healthcare journey, made simpler. Explore hospital
              departments, connect with doctors online and manage your
              consultations in one convenient place.
            </p>

            <div className="hero-actions">
              {isAuthenticated ? (
                <Link to="/dashboard" className="premium-button premium-button-primary">
                  Go to my dashboard
                  <Icon name="arrow" className="h-4 w-4" />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="premium-button premium-button-primary">
                    Get started
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                  <Link to="/login" className="premium-button premium-button-secondary">
                    Sign in
                  </Link>
                </>
              )}
            </div>

            <div className="hero-assurance">
              <span>
                <Icon name="check" className="h-4 w-4" />
                Convenient access
              </span>
              <span>
                <Icon name="check" className="h-4 w-4" />
                Doctor-led care
              </span>
              <span>
                <Icon name="check" className="h-4 w-4" />
                Verified prescriptions
              </span>
            </div>
          </div>

          <MedicalIllustration />
        </div>

        <div className="hero-bottom-line" />
      </section>

      {/* Quick information */}
      <section className="trust-strip">
        <div className="premium-container trust-strip-inner">
          <div className="trust-item">
            <span className="trust-icon">
              <Icon name="consultation" />
            </span>
            <span>
              <strong>Online consultations</strong>
              <small>Connect with a doctor</small>
            </span>
          </div>

          <div className="trust-divider" />

          <div className="trust-item">
            <span className="trust-icon">
              <Icon name="prescription" />
            </span>
            <span>
              <strong>Digital prescriptions</strong>
              <small>Access verified records</small>
            </span>
          </div>

          <div className="trust-divider" />

          <div className="trust-item">
            <span className="trust-icon">
              <Icon name="shield" />
            </span>
            <span>
              <strong>Doctor-led decisions</strong>
              <small>Professional medical care</small>
            </span>
          </div>
        </div>
      </section>

      <main>
        {/* Services */}
        <section className="premium-section services-section" id="services">
          <div className="premium-container">
            <SectionHeading
              eyebrow="OUR SERVICES"
              title="Healthcare services, thoughtfully connected"
              description="Access essential hospital services through one convenient online platform."
              centered
            />

            <div className="services-grid">
              {SERVICES.map((service) => (
                <article className="service-card" key={service.number}>
                  <div className="service-card-top">
                    <span className="service-icon">
                      <Icon name={service.icon} />
                    </span>
                    <span className="service-number">{service.number}</span>
                  </div>
                  <h3>{service.title}</h3>
                  <p>{service.description}</p>
                  <Link to="/register" className="service-link">
                    Explore service
                    <Icon name="arrow" className="h-4 w-4" />
                  </Link>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Departments */}
        <section className="premium-section departments-section" id="departments">
          <div className="premium-container">
            <div className="departments-heading-row">
              <SectionHeading
                eyebrow="FIND THE RIGHT CARE"
                title="Explore our departments"
                description="Discover available hospital departments and the services they provide."
              />

              <Link to="/prescriptions/verify" className="text-link">
                Verify a prescription
                <Icon name="arrow" className="h-4 w-4" />
              </Link>
            </div>

            <div className="department-search-wrap">
              <Icon name="search" className="department-search-icon" />
              <label htmlFor="department-search" className="sr-only">
                Search departments or services
              </label>
              <input
                id="department-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search a department, service or symptom..."
              />
              <span className="department-search-count">
                {departments.length} departments
              </span>
            </div>

            {totalDoctors > 0 && (
              <p className="department-result-summary">
                {totalDoctors} doctors listed across available departments
              </p>
            )}

            {notice && (
              <div className="homepage-notice" role="status">
                <Icon name="shield" className="h-4 w-4" />
                <span>{notice}</span>
              </div>
            )}

            {isLoading && (
              <div className="departments-grid">
                {[0, 1, 2].map((item) => (
                  <DepartmentSkeleton key={item} />
                ))}
              </div>
            )}

            {!isLoading && error && (
              <div className="homepage-state homepage-error">
                <span className="state-icon">
                  <Icon name="alert" />
                </span>
                <h3>Could not load departments</h3>
                <p>{error}</p>
                <button
                  type="button"
                  className="premium-button premium-button-primary"
                  onClick={loadDepartments}
                >
                  Try again
                </button>
              </div>
            )}

            {!isLoading && !error && departments.length === 0 && (
              <div className="homepage-state">
                <h3>No departments published yet</h3>
                <p>
                  Once the hospital administrator adds departments, they will
                  appear here.
                </p>
              </div>
            )}

            {!isLoading &&
              !error &&
              departments.length > 0 &&
              filteredDepartments.length === 0 && (
                <div className="homepage-state">
                  <h3>No matches for “{query.trim()}”</h3>
                  <p>
                    Try another search term or ask the Service Navigator for
                    help finding a department.
                  </p>
                  <div className="state-actions">
                    <button
                      type="button"
                      className="premium-button premium-button-secondary"
                      onClick={() => setQuery('')}
                    >
                      Clear search
                    </button>
                    <button
                      type="button"
                      className="premium-button premium-button-primary"
                      onClick={() =>
                        openAiHelper(
                          `Which department handles "${query.trim()}"?`,
                        )
                      }
                    >
                      Ask Service Navigator
                    </button>
                  </div>
                </div>
              )}

            {!isLoading && !error && filteredDepartments.length > 0 && (
              <div className="departments-grid">
                {filteredDepartments.map((department) => (
                  <DepartmentCard
                    key={department.id}
                    department={department}
                  />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* How it works */}
        <section className="premium-section process-section" id="how-it-works">
          <div className="premium-container">
            <SectionHeading
              eyebrow="SIMPLE BY DESIGN"
              title="Your healthcare journey in four steps"
              description="A straightforward process that helps you access the right care."
              centered
            />

            <div className="process-grid">
              {[
                {
                  step: '01',
                  title: 'Choose a department',
                  body: 'Explore available services and select the department that best matches your needs.',
                },
                {
                  step: '02',
                  title: 'Complete payment',
                  body: 'Pay the consultation fee through the available hospital payment process.',
                },
                {
                  step: '03',
                  title: 'Connect with a doctor',
                  body: 'Share your symptoms and communicate with your assigned doctor.',
                },
                {
                  step: '04',
                  title: 'Receive your care plan',
                  body: 'Access verified prescriptions or follow your doctor’s recommendation for an in-person visit.',
                },
              ].map((item, index) => (
                <article className="process-card" key={item.step}>
                  <div className="process-step-row">
                    <span className="process-number">{item.step}</span>
                    {index < 3 && <span className="process-connector" />}
                  </div>
                  <h3>{item.title}</h3>
                  <p>{item.body}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* AI Service Navigator */}
        <section className="premium-section navigator-section" id="service-navigator">
          <div className="premium-container">
            <div className="navigator-panel">
              <div className="navigator-decoration" />
              <div className="navigator-content">
                <span className="navigator-label">
                  <Icon name="sparkle" className="h-4 w-4" />
                  SERVICE NAVIGATOR
                </span>
                <h2>Not sure where to start?</h2>
                <p>
                  Our AI Service Navigator can help you find a relevant
                  department and organise your symptom notes before speaking
                  with a doctor.
                </p>

                <div className="navigator-prompts">
                  {AI_PROMPTS.map((prompt) => (
                    <button
                      type="button"
                      key={prompt}
                      onClick={() => openAiHelper(prompt)}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className="premium-button navigator-button"
                  onClick={() => openAiHelper()}
                >
                  Open Service Navigator
                  <Icon name="arrow" className="h-4 w-4" />
                </button>

                <p className="navigator-disclaimer">
                  This tool provides service navigation only. It does not
                  diagnose conditions or prescribe medication and is not a
                  substitute for professional medical advice.
                </p>
              </div>

              <div className="navigator-art" aria-hidden="true">
                <div className="navigator-art-circle">
                  <Icon name="sparkle" className="h-14 w-14" />
                </div>
                <div className="navigator-art-orbit" />
                <span className="navigator-art-dot" />
              </div>
            </div>
          </div>
        </section>

        {/* Emergency guidance */}
        <section className="premium-container emergency-section">
          <div className="emergency-panel">
            <span className="emergency-icon">
              <Icon name="alert" />
            </span>
            <div>
              <h2>Experiencing a medical emergency?</h2>
              <p>
                Do not wait for an online reply. Chest pain, difficulty
                breathing, severe bleeding, sudden weakness or slurred speech,
                confusion, or thoughts of self-harm require immediate attention.
                Call your local emergency number (e.g. 999 / 112) or go
                straight to the nearest emergency department.
              </p>
            </div>
          </div>
        </section>

        {/* Prescription verification callout */}
        <section className="premium-container verification-section">
          <div className="verification-panel">
            <div>
              <span className="section-eyebrow">PRESCRIPTION CHECK</span>
              <h2>Have a prescription to verify?</h2>
              <p>
                Use our public verification page to check a prescription
                without signing in.
              </p>
            </div>
            <Link
              to="/prescriptions/verify"
              className="premium-button premium-button-light"
            >
              Verify prescription
              <Icon name="arrow" className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="premium-footer" id="contact">
        <div className="premium-container footer-main">
          <div className="footer-brand">
            <Link to="/" className="footer-logo">
              <span className="footer-logo-mark">+</span>
              <span>
                <strong>MedConnect Hospital</strong>
                <small>Online healthcare services</small>
              </span>
            </Link>
            <p>
              Connecting patients with hospital services through a convenient
              online experience.
            </p>
          </div>

          <div className="footer-links">
            <h3>Explore</h3>
            <a href="#services">Our services</a>
            <a href="#departments">Departments</a>
            <a href="#how-it-works">How it works</a>
          </div>

          <div className="footer-links">
            <h3>Patient resources</h3>
            <Link to="/login">Patient sign in</Link>
            <Link to="/register">Create an account</Link>
            <Link to="/prescriptions/verify">Verify prescription</Link>
          </div>

          <div className="footer-links">
            <h3>Need assistance?</h3>
            <button type="button" onClick={() => openAiHelper()}>
              Open Service Navigator
            </button>
            <span>For emergencies, visit your nearest emergency department.</span>
          </div>
        </div>

        <div className="premium-container footer-bottom">
          <span>
            © {new Date().getFullYear()} MedConnect Hospital.
          </span>
          <span>Healthcare access, made simpler.</span>
        </div>
      </footer>
    </div>
  );
}
