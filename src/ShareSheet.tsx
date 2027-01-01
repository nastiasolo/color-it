import { useEffect, useRef, useState } from 'react';
import { type Story, makeStoryImage, storyFileName } from './storyImage';

/** Phones get the system share menu, which includes Instagram. Computers get a download. */
function canShareFile(file: File): boolean {
  return matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] }) === true;
}

/** Opens as soon as it is rendered. The picture is made first, because sharing must start right from the tap. */
export function ShareSheet({ story, onClose }: { story: Story; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [picture, setPicture] = useState<{ file: File; url: string; withCounts: boolean } | null>(null);
  // Off every time: the counts can be personal, so they are added on purpose.
  const [withCounts, setWithCounts] = useState(false);
  const [failed, setFailed] = useState(false);
  // The picture shows the moment Share was tapped, even if data reloads meanwhile.
  const [fixed] = useState(story);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  useEffect(() => {
    let url: string | undefined;
    let closed = false;
    makeStoryImage(fixed, withCounts).then(
      (blob) => {
        if (closed) return;
        url = URL.createObjectURL(blob);
        setPicture({ file: new File([blob], storyFileName(fixed.name, fixed.year), { type: 'image/png' }), url, withCounts });
      },
      () => !closed && setFailed(true),
    );
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, [fixed, withCounts]);

  // After the switch is tapped, the old picture stays on screen but cannot be shared.
  const ready = picture?.withCounts === withCounts;

  const share = async (file: File) => {
    try {
      await navigator.share({ files: [file] });
      onClose();
    } catch (error) {
      // Closing the system menu is not a failure.
      if ((error as Error).name !== 'AbortError') setFailed(true);
    }
  };

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="share-title"
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-inner">
        <h2 id="share-title">Share {fixed.year}</h2>
        <div className="story-preview">
          {picture ? (
            <img src={picture.url} width={1080} height={1920} alt={`${fixed.name}, ${fixed.year}, as a picture for Stories`} />
          ) : (
            !failed && <p role="status">Drawing…</p>
          )}
        </div>
        <label className="toggle">
          <input
            type="checkbox"
            checked={withCounts}
            onChange={(e) => {
              setFailed(false);
              setWithCounts(e.target.checked);
            }}
          />
          Show day counts
        </label>
        {failed && (
          <p className="error" role="alert">
            Couldn't share the picture. Close this and try again.
          </p>
        )}
        {picture &&
          (canShareFile(picture.file) ? (
            <button type="button" className="primary" disabled={!ready} onClick={() => share(picture.file)}>
              Share picture
            </button>
          ) : !ready ? (
            <button type="button" className="primary" disabled>
              Download picture
            </button>
          ) : (
            <a className="primary" href={picture.url} download={picture.file.name}>
              Download picture
            </a>
          ))}
        <button type="button" className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}
