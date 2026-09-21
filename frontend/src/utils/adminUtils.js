export function checkIsApprovedAdmin(user, isSignedIn) {
  if (!isSignedIn || !user) return false;
  if (user.role === 'admin' || user.isAdmin === true) return true;
  if (user.email && user.email.toLowerCase() === 'admin@iimaspirant.in') return true;
  return false;
}
