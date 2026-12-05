import { useEffect, useState } from 'react';

/**
 * An image file chosen in the browser, with an address for its preview that is freed when the
 * image is replaced or the page closes. Returns [{ file, url } or null, choose(file or null)].
 */
export function useChosenImage() {
  const [image, setImage] = useState(null);
  useEffect(() => () => image && URL.revokeObjectURL(image.url), [image]);
  const choose = (file) => setImage(file && { file, url: URL.createObjectURL(file) });
  return [image, choose];
}
