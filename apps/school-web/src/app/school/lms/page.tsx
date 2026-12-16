import { redirect } from 'next/navigation';

/** Legacy path — canonical LMS lives at `/lms` with its own layout/providers. */
export default function SchoolLmsRedirectPage() {
  redirect('/lms');
}
