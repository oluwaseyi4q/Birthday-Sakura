import { createRoot } from "react-dom/client";
import BirthdaySakura from "./BirthdaySakura.jsx";

document.body.style.margin = "0";

// Change the name, sender and message here
createRoot(document.getElementById("root")).render(
  <BirthdaySakura name="Naomi" from="Seyi" />
);
