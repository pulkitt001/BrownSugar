import { redirect } from 'next/navigation';

export default function ConcernsRedirect() {
  redirect('/admin/categories');
}
