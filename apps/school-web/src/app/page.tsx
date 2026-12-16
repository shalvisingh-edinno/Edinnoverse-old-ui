import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';

export default function SchoolHomePage() {
  const cookieStore = cookies();
  const token = cookieStore.get('access_token')?.value;

  if (token) {
    redirect('/lms');
  }

  redirect('/login');
}
