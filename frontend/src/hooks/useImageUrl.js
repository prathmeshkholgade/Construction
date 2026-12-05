import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { loadImage } from '../slices/authSlice.js';

/**
 * An address the browser can show for an image path of the API that needs the access token, such
 * as user.photoPath. Null while it loads, when it fails and without a path. The path changes with
 * the image, so a new image is loaded once.
 */
export function useImageUrl(imagePath) {
  const dispatch = useDispatch();
  const [loaded, setLoaded] = useState({ path: null, url: null });

  useEffect(() => {
    if (!imagePath) return undefined;
    let url = null;
    let active = true;
    dispatch(loadImage(imagePath)).then((result) => {
      if (!loadImage.fulfilled.match(result)) return;
      url = result.payload;
      if (active) setLoaded({ path: imagePath, url });
      else URL.revokeObjectURL(url);
    });
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [dispatch, imagePath]);

  return imagePath && loaded.path === imagePath ? loaded.url : null;
}
