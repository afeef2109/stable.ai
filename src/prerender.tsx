import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { LandingPage } from "@/site/LandingPage";

/** The home page as HTML. Used only while building. */
export const render = () => renderToString(<StrictMode><LandingPage /></StrictMode>);
