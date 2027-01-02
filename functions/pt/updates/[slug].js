import { serveBundledArticle } from "../../_lib/article-bundle.js";
export const onRequestGet = (context) => serveBundledArticle(context, "pt");
export const onRequestHead = (context) => serveBundledArticle(context, "pt");
