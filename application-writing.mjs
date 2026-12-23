const clean = (value, fallback) => {
  const text = String(value ?? '').trim();
  return text || fallback;
};

const line = (value) => String(value ?? '').trim();

const formatDate = (date) => {
  const parsed = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(parsed.getTime())) return '[Date]';
  return new Intl.DateTimeFormat('en-NG', {
    day: 'numeric',
    month: 'long',
    year: 'numeric'
  }).format(parsed);
};

export function buildApplicationDrafts({ student = {}, target = {}, form = {}, now = new Date() } = {}) {
  const name = clean(student.full_name, '[Your full name]');
  const course = clean(student.course_of_study || student.department, '[Your course]');
  const level = clean(student.level, '[Your current level]');
  const institution = clean(student.institution, '[Your institution]');
  const email = clean(form.student_email || student.email, '[Your email address]');
  const phone = clean(form.student_phone || student.phone, '[Your phone number]');
  const organisation = clean(form.organisation || target.name, '[Organisation name]');
  const role = clean(form.role_title || target.role_title, '[SIWES / Industrial Training department]');
  const contact = clean(form.contact_name, 'Recruitment Team');
  const duration = clean(form.duration, '[Training duration]');
  const startDate = clean(form.start_date, '[Expected start date]');
  const interest = clean(form.interest, '[Add one genuine reason you are interested in this organisation or its work]');
  const skills = clean(form.skills, '[Add two or three relevant skills you can demonstrate]');
  const evidence = clean(form.evidence, '[Describe one real project, course assignment, volunteer activity or practical experience]');
  const portfolio = line(form.portfolio);
  const today = formatDate(now);
  const address = line(target.address);
  const organisationAddress = address ? address + '\n' : '';
  const signature = 'Kind regards,\n' + name + '\n' + course + ' | ' + institution + '\n' + email + '\n' + phone;
  const trainingPeriod = duration + ', starting ' + startDate;

  const enquirySubject = 'SIWES / Industrial Training Enquiry | ' + course + ' | ' + name;
  const enquiryBody = 'Dear ' + contact + ',\n\n' +
    'I am a ' + level + ' student studying ' + course + ' at ' + institution + '. I am seeking a SIWES / Industrial Training placement for ' + trainingPeriod + '.\n\n' +
    'I am contacting ' + organisation + ' because ' + interest + '. My relevant skills include ' + skills + ', which I have developed through ' + evidence + '.\n\n' +
    'Could you please let me know whether your organisation is accepting students for this training period, and share the application process and required documents? I can provide my CV and institution introduction letter as required.\n\n' +
    signature;

  const applicationSubject = 'Application for SIWES / Industrial Training | ' + name + ' | ' + course;
  const applicationBody = 'Dear ' + contact + ',\n\n' +
    'I am writing to apply for the ' + role + ' opportunity at ' + organisation + '. I am a ' + level + ' student of ' + course + ' at ' + institution + ', and my required training period is ' + trainingPeriod + '.\n\n' +
    'I am interested in this opportunity because ' + interest + '. I can bring a willingness to learn and the following relevant skills: ' + skills + '. I have practised these through ' + evidence + '.\n\n' +
    'I can provide my CV and relevant school documentation for your review. Please let me know if you need any additional information or if there are further steps I should complete.' +
    (portfolio ? '\n\nPortfolio / project link: ' + portfolio : '') +
    '\n\n' + signature;

  const coverLetter = name + '\n' + email + ' | ' + phone + '\n' + today + '\n\n' +
    'Recruitment Team\n' + organisation + '\n' + organisationAddress +
    '\nDear ' + contact + ',\n\n' +
    'RE: APPLICATION FOR SIWES / INDUSTRIAL TRAINING IN ' + role.toUpperCase() + '\n\n' +
    'I am a ' + level + ' student of ' + course + ' at ' + institution + ', seeking a SIWES / Industrial Training placement for ' + trainingPeriod + '. I am applying to ' + organisation + ' because ' + interest + '.\n\n' +
    'My relevant skills include ' + skills + '. I have developed and practised them through ' + evidence + '. I would value the opportunity to learn from your team, contribute to appropriate tasks and build practical experience related to my course of study.' +
    (portfolio ? '\n\nA relevant project or portfolio is available here: ' + portfolio : '') +
    '\n\nI can provide my CV, institution introduction letter and any other documents required for the placement. Thank you for considering my application. I would appreciate the opportunity to discuss the next steps.\n\n' +
    'Yours faithfully,\n' + name + '\n' + course + ' | ' + institution + '\n' + email + '\n' + phone;

  const followUpSubject = 'Follow-up: SIWES / Industrial Training Enquiry | ' + name;
  const followUpBody = 'Dear ' + contact + ',\n\n' +
    'I hope you are well. I am following up on the SIWES / Industrial Training ' +
    'enquiry/application I sent to ' + organisation + ' on [Date you sent the first email]. I remain interested in the opportunity for ' + trainingPeriod + '.\n\n' +
    'Could you please let me know whether there is an update on availability or the next step in the process? I would be happy to provide any additional information required.\n\n' +
    'Thank you for your time.\n\n' + signature;

  const aiPrompt = 'Act as a university career adviser helping a student prepare an honest SIWES / Industrial Training application.\n\n' +
    'Please improve the draft for this organisation. Return: (1) a clear email subject, (2) a concise email body, and (3) a one-page cover letter. Keep the tone professional, natural and specific. Do not use inflated language, generic praise or clichés. Do not invent skills, work experience, grades, projects, company facts or achievements. Keep any missing information as a clearly marked [placeholder] and tell the student what must be filled in before sending.\n\n' +
    'STUDENT DETAILS\nName: ' + name + '\nCourse: ' + course + '\nLevel: ' + level + '\nInstitution: ' + institution + '\nTraining period: ' + trainingPeriod + '\nEmail: ' + email + '\nPhone: ' + phone + '\n\n' +
    'ORGANISATION\nName: ' + organisation + '\nDepartment / opportunity: ' + role + '\nContact: ' + contact + '\n\n' +
    'STUDENT-PROVIDED DETAILS\nWhy this organisation: ' + interest + '\nRelevant skills: ' + skills + '\nEvidence / project: ' + evidence + '\nPortfolio: ' + (portfolio || '[No portfolio link provided]') + '\n\n' +
    'Keep the message concise. Make the request clear: confirm whether the organisation accepts SIWES students for the stated period and explain how to apply.';

  return {
    enquiry: { label: 'Initial enquiry email', subject: enquirySubject, body: enquiryBody },
    application: { label: 'Application email', subject: applicationSubject, body: applicationBody },
    coverLetter: { label: 'Formal cover letter', subject: '', body: coverLetter },
    followUp: { label: 'Polite follow-up email', subject: followUpSubject, body: followUpBody },
    aiPrompt: { label: 'Prompt for further tailoring', subject: '', body: aiPrompt }
  };
}
