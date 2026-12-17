
# UI/UX Guidelines

## 1. Design Direction

Polyglot Academy uses an academic, clear and structured visual language.

The interface should communicate:
- Trust.
- Learning progress.
- Organization.
- Readability.
- Consistency.

Avoid overly playful or distracting layouts.

## 2. Application Separation

Learner Web:
- Learning-focused navigation.
- Course discovery.
- Lesson experience.
- Progress and personal learning.

Admin Web:
- Data tables.
- Content forms.
- Review queues.
- Management navigation.
- Operational dashboards.

## 3. Design System

Create shared tokens for:
- Color.
- Typography.
- Spacing.
- Border radius.
- Shadows.
- Breakpoints.
- Focus states.
- Z-index layers.

Do not define unrelated colors and spacing values repeatedly across pages.

## 4. Responsive Design

Support:
- Mobile.
- Tablet.
- Desktop.

All key learner workflows must remain usable on mobile.

Admin interfaces should support smaller screens where practical, while prioritizing efficient desktop workflows.

## 5. Accessibility

- Use semantic HTML.
- Provide labels for form fields.
- Support keyboard navigation.
- Show visible focus states.
- Provide accessible error messages.
- Do not rely on color alone to convey status.
- Maintain readable contrast.

## 6. Learning Content

- Preserve paragraph and exercise readability.
- Support Unicode and CJK fonts.
- Avoid clipping Japanese, Chinese and Korean characters.
- Support pronunciation and reading annotations where required.
- Make audio controls accessible.

## 7. UI States

Every data-driven page must consider:
- Loading.
- Empty.
- Error.
- Success.
- Disabled.
- Permission denied.
- Expired session.

## 8. Forms

- Validate on the client for usability.
- Validate again on the server.
- Explain field errors clearly.
- Prevent accidental duplicate submissions.
- Show saving and submission states.

## 9. Consistency

Reuse shared components when appropriate.

Do not build a second design system inside an individual feature.
