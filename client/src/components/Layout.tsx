import { observer } from 'mobx-react-lite';
import { userStore } from '../stores/Users/user.store';
import { OwnerLayout } from './OwnerLayout';
import { CommitteeLayout } from './CommitteeLayout';

interface LayoutProps {
  children: React.ReactNode;
}

export const Layout = observer(({ children }: LayoutProps) => {
  const isOwner = userStore.currentUser?.role === 'Owner' || !!userStore.currentUser?.ownerId;
  const isCommitteeMember = userStore.currentUser?.role === 'CommitteeMember' || 
                           userStore.currentUser?.role === 'Treasurer' ||
                           userStore.currentUser?.role === 'SuperAdmin';
  
  // If user is both owner and committee member, show CommitteeLayout
  // (can be changed in the future if needed)
  if (isCommitteeMember) {
    return <CommitteeLayout>{children}</CommitteeLayout>;
  }
  
  if (isOwner) {
    return <OwnerLayout>{children}</OwnerLayout>;
  }
  
  // Fallback - if no role is defined, show CommitteeLayout as default
  // (or could show a simple layout for guests)
  return <CommitteeLayout>{children}</CommitteeLayout>;
});
