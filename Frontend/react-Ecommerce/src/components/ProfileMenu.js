import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { FaChevronDown } from 'react-icons/fa';
import { LogOut } from '../features/userSlice';
import NavMenu from './NavMenu';

const row = 'block w-full px-5 py-2.5 text-left text-[15px] hover:bg-neutral-100';

export default function ProfileMenu({ open, setOpen, openAccount, showToast }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const name = useSelector((state) => state.users.logInName) || 'Your account';
  const email = useSelector((state) => state.users.logInEmail);

  const edit = (form) => {
    setOpen(null);
    openAccount(form);
  };

  const signOut = () => {
    setOpen(null);
    dispatch(LogOut());
    showToast('You are signed out.', 'info');
    navigate('/');
  };

  return (
    <NavMenu
      name="profile"
      open={open}
      setOpen={setOpen}
      buttonLabel={`Account menu, ${name}`}
      buttonClass="flex h-11 items-center gap-2 rounded px-2 text-sm font-medium hover:bg-neutral-100"
      button={
        <>
          <span aria-hidden="true" className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand text-white">{name.trim()[0].toUpperCase()}</span>
          <span className="max-w-[calc(100vw-250px)] truncate sm:max-w-[240px] lg:max-w-[150px] xl:max-w-[240px]">{name}</span>
          <FaChevronDown aria-hidden="true" className="text-[10px] text-neutral-600" />
        </>
      }
      panelLabel="Account"
      panelClass="lg:w-[260px]"
    >
      <div className="border-b border-neutral-200 px-5 py-3.5">
        <p className="truncate font-medium">{name}</p>
        <p className="truncate text-sm text-neutral-600">{email}</p>
      </div>
      <ul className="py-1.5">
        <li><Link to="/orders" onClick={() => setOpen(null)} className={row}>Orders</Link></li>
        <li><button type="button" onClick={() => edit('name')} className={row}>Edit name</button></li>
        <li><button type="button" onClick={() => edit('address')} className={row}>Shipping address</button></li>
      </ul>
      <div className="border-t border-neutral-200 py-1.5">
        <button type="button" onClick={signOut} className={row}>Sign out</button>
      </div>
    </NavMenu>
  );
}
