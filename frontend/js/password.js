<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>Forgot Password | TutorLink LK</title>
<link rel="stylesheet" href="css/auth-booking.css">
<link rel="stylesheet" href="css/theme.css">
</head>
<body>

  <!-- ===================== HEADER ===================== -->
  <header class="site-header">
    <div class="container header-inner">
      <a href="index.html" class="brand">
        <span class="brand-mark">TL</span>
        <span>
          TutorLink LK
          <span class="brand-tag">Home Tutor Finding Platform</span>
        </span>
      </a>

      <nav class="main-nav">
        <a href="index.html">Home</a>
        <a href="parent-register.html">Find a Tutor</a>
        <a href="tutor-register.html">Become a Tutor</a>
      </nav>

      <div class="header-actions">
        <a href="index.html" class="btn btn-outline btn-sm">Back to Home</a>
      </div>
    </div>
  </header>

  <!-- ===================== FORGOT PASSWORD FORM ===================== -->
  <main class="auth-section">
    <div class="container">
      <div class="auth-wrapper">

        <a href="login.html" class="back-home-link">&larr; Back to Login</a>

        <div class="auth-header">
          <div class="security-icon-wrap">🔒</div>
          <span class="eyebrow">Account Security</span>
          <h1>Reset Your Password</h1>
          <p>Enter the email address linked to your account and we'll help you get back in safely.</p>
        </div>

        <form class="card auth-card" id="forgotPasswordForm" action="#" method="post">

          <div class="info-box">
            <span class="info-icon">🛡️</span>
            <p>
              <strong>For your security:</strong> a password reset link will only be sent if the
              email address matches an existing TutorLink LK account. The link will expire after
              a limited time.
            </p>
          </div>

          <div class="form-group">
            <label for="resetEmail">Registered Email Address</label>
            <input type="email" id="resetEmail" name="email" placeholder="you@example.com" required>
            <span class="form-hint">Use the email address you registered with as a Parent or Tutor.</span>
          </div>

          <button type="submit" class="btn btn-primary btn-block">Send Reset Link</button>

          <ol class="steps-list">
            <li><span class="step-num">1</span> Enter your registered email address above.</li>
            <li><span class="step-num">2</span> Check your inbox for a password reset link.</li>
            <li><span class="step-num">3</span> Click the link and create a new, secure password.</li>
            <li><span class="step-num">4</span> Log in to TutorLink LK with your new password.</li>
          </ol>

        </form>

        <p class="auth-footer-note">
          Remembered your password? <a href="login.html">Back to Login</a>
        </p>

      </div>
    </div>
  </main>

  <!-- ===================== FOOTER ===================== -->
  <footer class="site-footer">
    <div class="container">
      <p>&copy; 2026 TutorLink LK. Connecting parents with trusted home tutors island-wide.</p>
    </div>
  </footer>
  <script type="module" src="js/password.js"></script>
  <script type="module" src="js/main.js"></script>

</body>
</html>
