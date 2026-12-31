import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { FaBell, FaBox, FaShoppingCart, FaTimes } from 'react-icons/fa';
import { clearUserNotifications, fetchUserNotifications, markAllAsRead, markAsRead, removeNotification } from '../features/notificationSlice';
import { TextButton } from './forms/Fields';
import CountBadge from './CountBadge';
import NavMenu from './NavMenu';

const TYPES = {
  order: { Icon: FaBox, page: '/orders' },
  cart: { Icon: FaShoppingCart, page: '/cart' },
};

function timeAgo(date) {
  const minutes = Math.floor((Date.now() - new Date(date)) / 60000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  if (days < 7) return days === 1 ? 'Yesterday' : `${days} days ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function NotificationMenu({ open, setOpen, showToast }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const email = useSelector((state) => state.users.logInEmail);
  const all = useSelector((state) => state.notifications.notifications);
  const notifications = useMemo(() => all.filter((n) => n.userEmail === email), [all, email]);
  const unread = notifications.filter((n) => !n.read).length;

  const run = (action) => dispatch(action).unwrap().catch((message) => showToast(message, 'error'));

  // Opening the menu loads the latest from the server
  const toggle = (next) => {
    if (next === 'notifications') run(fetchUserNotifications(email));
    setOpen(next);
  };

  const visit = (notification) => {
    if (!notification.read) run(markAsRead(notification.id));
    const page = TYPES[notification.type]?.page;
    if (page) {
      setOpen(null);
      navigate(page);
    }
  };

  return (
    <NavMenu
      name="notifications"
      open={open}
      setOpen={toggle}
      buttonLabel={unread ? `Notifications, ${unread} unread` : 'Notifications'}
      buttonClass="nav-icon"
      button={<><FaBell aria-hidden="true" /><CountBadge count={unread} /></>}
      panelLabel="Notifications"
      panelClass="lg:w-[400px]"
    >
      <header className="flex min-h-[64px] items-center justify-between gap-4 bg-brand px-5 text-white on-dark">
        <h2 className="pt-1 text-3xl">Notifications</h2>
        {notifications.length > 0 && (
          <div className="flex gap-4">
            {unread > 0 && <TextButton onClick={() => run(markAllAsRead(email))} className="py-3 !text-white">Mark all read</TextButton>}
            <TextButton onClick={() => run(clearUserNotifications(email))} className="py-3 !text-white">Clear</TextButton>
          </div>
        )}
      </header>

      {notifications.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="display text-3xl">No notifications yet</p>
          <p className="mt-2">Updates about your cart and orders will show here.</p>
        </div>
      ) : (
        <ul className="max-h-[min(420px,60dvh)] divide-y-2 divide-dashed divide-ink/20 overflow-y-auto overscroll-contain">
          {notifications.map((notification) => {
            const { Icon = FaBell } = TYPES[notification.type] || {};
            return (
              <li key={notification.id} className={`flex items-start ${notification.read ? '' : 'bg-brand-tint'}`}>
                <button type="button" onClick={() => visit(notification)} className="flex min-w-0 flex-1 gap-3 py-3.5 pl-5 text-left hover:bg-black/[.03]">
                  <Icon aria-hidden="true" className={`mt-1 h-4 w-4 flex-shrink-0 ${notification.read ? 'text-ink/70' : 'text-brand'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 text-[15px]">
                      <span className={notification.read ? '' : 'font-semibold'}>{notification.title}</span>
                      {!notification.read && <span className="h-2 w-2 flex-shrink-0 rounded-full bg-brand"><span className="sr-only">Unread</span></span>}
                    </span>
                    <span className="mt-0.5 block break-words text-[15px]">{notification.message}</span>
                    <time dateTime={notification.createdAt} className="mt-1 block text-sm text-ink/75">{timeAgo(notification.createdAt)}</time>
                  </span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete notification: ${notification.title}`}
                  onClick={() => run(removeNotification(notification.id))}
                  className="flex h-11 w-11 flex-shrink-0 items-center justify-center text-sm text-ink/70 hover:text-ink lg:mr-1"
                >
                  <FaTimes aria-hidden="true" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </NavMenu>
  );
}
