import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { applyRouteMetaToDocument } from '../seo/routeMeta';

export default function RouteMeta() {
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    applyRouteMetaToDocument(pathname);
  }, [pathname]);

  return null;
}
