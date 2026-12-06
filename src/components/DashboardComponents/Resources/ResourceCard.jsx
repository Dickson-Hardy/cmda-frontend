import DOMPurify from "dompurify";
import icons from "~/assets/js/icons";
import { classNames } from "~/utilities/classNames";

const ResourceCard = ({ title, subtitle, type, image, width = 240, className }) => {
  return (
    <div className={classNames("bg-white rounded-2xl border overflow-hidden", className)} style={{ width }}>
      <img src={image} alt={title || "Resource"} className="bg-onPrimary h-32 w-full rounded-t-2xl object-cover" />
      <div className="p-4">
        <div className="flex items-center gap-2">
          <span>{["Webinar", "Others"].includes(type) ? icons.play : icons.newspaper}</span>
          <h4 className="text-sm font-bold truncate">{title}</h4>
        </div>
        <div
          className="text-gray-dark text-xs mt-2 line-clamp-2"
          dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(subtitle || "") }}
        />
      </div>
    </div>
  );
};

export default ResourceCard;
