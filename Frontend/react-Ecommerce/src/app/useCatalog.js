import { useEffect, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchReviews } from '../features/reviewSlice';
import { fetchSellers } from '../features/sellerSlice';
import { sellerNames, summarizeRatings } from './catalog';

// Products, plus the real ratings and seller names that go with them
export function useCatalog() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.products.productList);
  const status = useSelector((state) => state.products.status);
  const reviews = useSelector((state) => state.reviews.reviews);
  const sellers = useSelector((state) => state.sellerList.sellerList);

  const viewer = useSelector((state) => state.users.logInEmail);

  useEffect(() => {
    dispatch(fetchReviews(viewer));
  }, [dispatch, viewer]);
  useEffect(() => {
    dispatch(fetchSellers());
  }, [dispatch]);

  const ratings = useMemo(() => summarizeRatings(reviews), [reviews]);
  const names = useMemo(() => sellerNames(sellers), [sellers]);

  return {
    products,
    ratings,
    names,
    // The product status also changes during cart updates, so only an empty list counts as loading
    loading: products.length === 0 && (status === 'idle' || status === 'loading'),
    failed: products.length === 0 && status === 'failed',
  };
}
