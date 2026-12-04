import { createRoot } from "react-dom/client";
import Host from "@/components/Host";
import Participant from "@/components/Participant";
import "@/app/globals.css";
import "@/app/participant.css";
import "@/app/host.css";

const mount = document.getElementById("app");
if (mount) {
  createRoot(mount).render(mount.dataset.page === "host" ? <Host /> : <Participant />);
}
