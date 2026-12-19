import Avatar from "@/components/ui/Avatar";
import { getMediaUrl } from "@/lib/media";
import PictureField from "./PictureField";

// Avatar and cover, the same for a profile and a community.
// "saved" has avatarId and coverId.
export default function PictureFields({ name, avatarLabel, saved, errors, onChange }) {
  return (
    <>
      <PictureField
        label={avatarLabel}
        hint="JPEG, PNG or WebP. We cut it to a square."
        savedUrl={getMediaUrl(saved.avatarId)}
        width={512}
        height={512}
        error={errors.avatarId}
        onChange={(picture) => onChange("avatar", picture)}
      >
        {(url) => <Avatar name={name} src={url} size="large" />}
      </PictureField>

      <PictureField
        label="Cover picture"
        hint="JPEG, PNG or WebP. It is three times as wide as it is high."
        savedUrl={getMediaUrl(saved.coverId)}
        width={1500}
        height={500}
        error={errors.coverId}
        onChange={(picture) => onChange("cover", picture)}
      >
        {(url) => (
          <div className="aspect-[3/1] overflow-hidden rounded-panel bg-primary-soft">
            {url && <img src={url} alt="" className="size-full object-cover" />}
          </div>
        )}
      </PictureField>
    </>
  );
}
