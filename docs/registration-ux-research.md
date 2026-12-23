# SIWESPath registration and onboarding UX research

Research date: 23 December 2026

## What matters for SIWESPath

SIWESPath is a student placement and SIWES workspace. The first account-creation action should not demand a full student record. A student should be able to understand the value, create an account quickly, confirm the email, and then complete the academic profile when the app needs it.

The research repeatedly points to the same practical pattern:

1. **Let people see the value first.** Public placement discovery should remain usable without an account. Ask for registration when a student wants to save or manage personal records.
2. **Keep account creation short.** Collect only a name, email and password. Institution, department, course, level, location and SIWES details belong in the profile setup after account creation.
3. **Use the browser properly.** Real labels, a semantic form, email input mode, autocomplete values, password-manager support and native validation reduce typing and prevent avoidable mistakes.
4. **Give users control.** Keep passwords hidden by default but offer a show/hide control. Never force duplicate email or password fields.
5. **Make recovery visible.** Password reset and confirmation-email resend should be easy to find, with neutral messages that do not expose whether an email is registered.
6. **Explain what happens next.** A small progress cue and a short explanation make the profile step feel expected rather than like a surprise second registration.
7. **Test real conditions.** Test on a phone, with autofill, slow connections, keyboard navigation, invalid input, duplicate accounts, unconfirmed email, Google sign-in and password recovery.

## What has been implemented

- Reduced email registration from five fields to three: full name, email and password.
- Deferred school and department until profile setup.
- Added email and name autocomplete metadata and the correct mobile email keyboard.
- Added a show/hide password control and clear minimum-length guidance.
- Kept native browser validation enabled.
- Added a visible password-reset entry point and reset-password page.
- Preserved Google sign-in.
- Added a direct route to browse placements before registering.
- Kept the existing page structure, colours and typography.

## Follow-up validation

The next useful product check is a small usability test with five to eight Nigerian students, preferably on mobile. Ask them to find a relevant placement, create an account, confirm the email and complete the student profile without coaching. Record completion, time, errors and where they hesitate. Do not infer conversion improvements until real usage data is available.

## Reference library: 50 guides, standards and case studies

### Core form and authentication guidance

1. [Chrome for Developers: Build a sign-up form that follows best practice](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-sign-up-form)
2. [web.dev: Sign-up form best practices](https://web.dev/articles/sign-up-form-best-practices)
3. [web.dev: Sign-in form best practices](https://web.dev/articles/sign-in-form-best-practices)
4. [Chrome for Developers: Build a sign-in form that follows best practice](https://developer.chrome.com/docs/modern-web-guidance/guides/forms/autofill-sign-in-form)
5. [W3C WAI: Forms Tutorial](https://www.w3.org/WAI/tutorials/forms/)
6. [W3C WAI: Labeling Controls](https://www.w3.org/WAI/tutorials/forms/labels/)
7. [Android Developers: Authentication and Onboarding](https://developer.android.com/design/ui/mobile/guides/patterns/onboarding)
8. [NN/g: A Checklist for Registration and Login Forms on Mobile](https://www.nngroup.com/articles/checklist-registration-login/)
9. [NN/g: Less Effort, More Completion: The EAS Framework for Simplifying Forms](https://www.nngroup.com/articles/eas-framework-simplify-forms/)
10. [NN/g: iPhone Apps Need Low Starting Hurdles](https://www.nngroup.com/articles/mobile-apps-initial-use/)
11. [NN/g: Login Walls Stop Users in Their Tracks](https://www.nngroup.com/articles/login-walls/)
12. [NN/g: Group Form Elements Effectively Using White Space](https://www.nngroup.com/articles/form-design-white-space/)
13. [NN/g: Marking Required Fields in Forms](https://www.nngroup.com/articles/required-fields/)
14. [NN/g: Preventing User Errors: Avoiding Unconscious Slips](https://www.nngroup.com/articles/slips/)
15. [NN/g: Mobile-App Onboarding: An Analysis of Components and Techniques](https://www.nngroup.com/articles/mobile-app-onboarding/)
16. [Baymard: 19 Ways to Simplify Sign Up](https://baymard.com/research-articles/simplifying-sign-up)
17. [Baymard: 5 Ways to Minimize Form Fields](https://baymard.com/research-articles/checkout-flow-average-form-fields)
18. [Baymard: Save Account Creation for the Confirmation Step](https://baymard.com/research-articles/delayed-account-creation)
19. [Baymard: Account Configuration and Onboarding Design Examples](https://baymard.com/ecommerce-design-examples/account-configuration-and-onboarding)
20. [Echobind: UX Best Practices for Designing Signup and Login Forms](https://echobind.com/post/designing-signup-and-login-forms)
21. [Learn UI Design: 15 Tips for Better Signup/Login UX](https://www.learnui.design/blog/tips-signup-login-ux.html)
22. [Superflow: Complete Login and Signup Checklist for SaaS](https://www.superflow.design/insights/the-complete-login-and-signup-checklist-for-saas-applications)
23. [GAIN: 13 Best Practices for Error-Friendly Forms](https://www.thisisgain.com/insights/13-best-practices-for-designing-error-friendly-forms-essential-tips-for-ux)
24. [UK Parliament Design System: Designing Forms](https://designsystem.parliament.uk/how-tos/designing-forms)
25. [UX4G: User Experience Handbook](https://www.ux4g.gov.in/assets/img/pdf/UX4G-Hanbook.pdf)
26. [GSMA: AgriTech UX Design Guidebook](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2025/10/AgriTech-UX-Design-Guidebook.pdf)
27. [Think with Google: Principles of Mobile App Design, Registration section](https://www.thinkwithgoogle.com/_qs/documents/1057/principles-of-mobile-app-design-engage-users-and-drive-conversions_v2.pdf)
28. [Think with Google: Mobile App UX Principles](https://www.thinkwithgoogle.com/_qs/documents/2596/Mobile_App_UX_Principles_6.pdf)
29. [Smashing Magazine: Form Design Patterns, Registration Form](https://www.smashingmagazine.com/2018/10/form-design-patterns-excerpt-a-registration-form/)
30. [UXPin: Web Form Design Best Practices](https://www.uxpin.com/studio/blog/web-form-design-best-practices/)

### Registration and onboarding case studies

31. [Formsort: Signup Form Tips from 10 SaaS Onboarding Experiences](https://formsort.com/article/saas-sign-up-flow-onboarding-design-tips/)
32. [David Hayward: OpenSolar Lean Registration and Guided Onboarding](https://davidhayward.uk/portfolio/opensolar-onboarding.html)
33. [Jesper Ørstrup Christensen: Graduateland Signup Flow](https://jesperorstrup.dk/portfolio/new-signup-flow/)
34. [Mathew Dobson: EKM Signup Process Redesign](https://mathewdobson.co.uk/portfolio/simplifying-the-ekm-signup-process-for-a-35-increase-in-conversion-rate/)
35. [Peter Staniszewski: Recruitment Application Registration Flow](https://peterstnsz.com/design/newcross/recruitment)
36. [Adele Nguedia: Student Admissions Registration Flow Optimization](https://nguediaadele.com/portfolio/registration-flow-optimization/)
37. [Oxford: Student Registration Portal Case Study](https://www.oxfordcorp.com/fr/insights/case-study/developed-student-registration-portal-for-big-10-university/)
38. [Victor Whyte: Benson Idahosa University Student App Redesign](https://thevictorwhyte.medium.com/benson-idahosa-university-student-mobile-app-redesign-ux-case-study-3b472696b11a)
39. [Macalester HCI: Redesigning a College Registration System](https://medium.com/macalester-hci/more-than-just-a-semi-functional-database-redesigning-macalesters-registration-system-ef1ac36d1e0f)
40. [CXL: SaaS Acquisition and Activation](https://cxl.com/blog/saas-acquisition-activation/)
41. [UX Planet: Registration Form Redesign Case Study](https://uxplanet.org/redesigning-the-registration-form-to-increase-the-completion-rate-of-the-registration-funnel-a-a72f480e54ed)
42. [Balsamiq: How to Design a Sign-up Flow](https://balsamiq.com/blog/sign-up-flow/)

### Form platforms, identity and implementation documentation

43. [Mailmodo: Registration Form Design Tips](https://www.mailmodo.com/guides/registration-form-design/)
44. [Typeform: Online Form Best Practices](https://www.typeform.com/blog/create-better-online-forms)
45. [Typeform: Registration Form Templates and Drop-off Reduction](https://www.typeform.com/guides/registration-form)
46. [Typeform: User-Friendly Form Design and Conversion](https://www.typeform.com/blog/interactive-form-boost-conversions)
47. [Jotform: How to Optimize Forms](https://www.jotform.com/blog/how-to-optimize-forms/)
48. [Google: Best Practices for Implementing Sign in with Google](https://developers.google.com/identity/siwg/best-practices)
49. [Google Identity: Sign in with Google Branding Guidelines](https://developers.google.com/identity/branding-guidelines)
50. [Supabase: Auth and Authentication Methods](https://supabase.com/docs/guides/auth)

## Important implementation notes

- Do not make every step a separate screen. The current flow uses one compact account form, followed by the already-existing profile setup when the user is authenticated.
- Do not introduce phone-number registration until the product has a reliable phone-verification channel and a support process for lost numbers.
- Do not enable Google One Tap or passkeys merely because they are fashionable. Keep the working Google OAuth button and email/password fallback; evaluate new methods with actual students and account-linking safeguards.
- Never reveal whether an email address has an account during password recovery.
- Keep the profile fields that SIWESPath genuinely needs for matching and logbook features, but explain why each is requested and allow users to save and return where practical.
