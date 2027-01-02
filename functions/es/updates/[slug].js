import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "es");
export const onRequestHead = (context) => serveBundledArticle(context, "es");
