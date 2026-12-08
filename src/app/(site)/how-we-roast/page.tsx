import { permanentRedirect } from "next/navigation";

/** How we roast was folded into the story page, then cut; its conveyor opens that page now. Old links land there. */
export default function HowWeRoast() {
  permanentRedirect("/about");
}
