// Where each role lands after logging in.
export function roleHome(role) {
  switch (role) {
    case 'DOCTOR':
      return '/doctor/queue';
    case 'ADMIN':
      return '/admin/doctors';
    default:
      return '/dashboard';
  }
}
