import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Le dossier api/ a son propre package-lock : on fixe la racine du front.
  turbopack: { root: path.resolve(__dirname) },
  // Les logos de marque viennent d'adresses quelconques : pas d'optimiseur d'images.
  images: { unoptimized: true },
};

export default nextConfig;
