import './PrivacyPolicy.css'

export default function PrivacyPolicy() {
  return (
    <main className="privacy-page">
      <header className="privacy-nav">
        <a href="/" className="privacy-logo">GLOWÉ</a>
        <a href="/">Back to store</a>
      </header>

      <section className="privacy-content">
        <p className="privacy-eyebrow">GLOWÉ · INFORMATION</p>
        <h1>Privacy Policy</h1>
        <p className="privacy-updated">Last updated: December 2026</p>

        <p>
          Welcome to GLOWÉ. This website is a demonstration project
          created for portfolio and educational purposes.
        </p>

        <h2>1. Project Purpose</h2>
        <p>
          GLOWÉ is a demonstration skincare e-commerce website.
          It is not currently operating as a real commercial store.
        </p>

        <h2>2. Information We Collect</h2>
        <p>
          When you use demonstration features such as checkout or
          order tracking, information you enter, including contact
          and order details, may be stored in the project's database
          to demonstrate website functionality.
        </p>

        <h2>3. Payment Information</h2>
        <p>
          Payments are simulated for demonstration purposes only.
          No real payment processing is currently provided.
          Do not enter real card details or sensitive financial
          information.
        </p>

        <h2>4. Data Security</h2>
        <p>
          Reasonable technical measures are used in this project
          to protect stored information. However, this demonstration
          website should not be used to submit sensitive or confidential
          personal information.
        </p>

        <h2>5. Third-Party Services</h2>
        <p>
          This project may use hosting and database services to
          demonstrate its functionality.
        </p>

        <h2>6. Contact</h2>
        <p>
          For questions about this demonstration project, please
          use the contact information provided on the portfolio.
        </p>

        <p className="privacy-note">
          By using this website, you acknowledge that GLOWÉ is
          a demonstration project and not a live payment-enabled store.
        </p>
      </section>

      <footer className="privacy-footer">
        <strong>GLOWÉ</strong>
        <p>Beauty, thoughtfully.</p>
      </footer>
    </main>
  )
}
