import { useDispatch, useSelector } from 'react-redux';
import { Link, useNavigate } from 'react-router-dom';
import { FaChevronDown } from 'react-icons/fa';
import { LogOut } from '../features/userSlice';
import NavMenu from './NavMenu';

const row = 'block w-full px-5 py-2.5 text-left font-semibold hover:bg-brand-tint hover:text-brand';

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
      buttonClass="flex h-11 items-center gap-2 rounded-[3px] px-1.5 text-[15px] font-semibold hover:bg-brand-tint sm:px-2"
      button={
        <>
          <span aria-hidden="true" className="hidden h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-brand text-white sm:flex">{name.trim()[0].toUpperCase()}</span>
          <span className="max-w-[calc(100vw-276px)] truncate sm:max-w-[240px] lg:max-w-[110px] xl:max-w-[200px]">{name}</span>
          <FaChevronDown aria-hidden="true" className="text-[10px] text-neutral-600" />
        </>
      }
      panelLabel="Account"
      panelClass="lg:w-[260px]"
    >
      <div className="bg-brand px-5 py-4 text-white">
        <p className="display truncate py-1 text-3xl !leading-none">{name}</p>
        <p className="truncate text-[15px]">{email}</p>
      </div>
      <ul className="py-1.5">
        <li><Link to="/orders" onClick={() => setOpen(null)} className={row}>Orders</Link></li>
        <li><button type="button" onClick={() => edit('name')} className={row}>Edit name</button></li>
        <li><button type="button" onClick={() => edit('address')} className={row}>Shipping address</button></li>
      </ul>
      <div className="border-t-2 border-dashed border-ink/30 py-1.5">
        <button type="button" onClick={signOut} className={row}>Sign out</button>
      </div>
    </NavMenu>
  );
}
