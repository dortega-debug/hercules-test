import { apiPlugin, storyblokInit } from "@storyblok/react/rsc";
import Page from "@/components/Page";
import Hero from "@/components/Hero";
import Feature from "@/components/Feature";
import Gallery from "@/components/Gallery";
import Acordeon from "@/components/Acordeon";
import TextBlock from "@/components/TextBlock";
import Cards from "@/components/Cards";
import Card from "@/components/Card";
import Details from "@/components/Details";
import DetailRow from "@/components/DetailRow";
import Cta from "@/components/Cta";
import Newsletter from "@/components/Newsletter";
import BeerList from "@/components/BeerList";
import Cerveza from "@/components/Cerveza";
import Carousel from "@/components/Carousel";
import Slide from "@/components/Slide";
import SectionsGrid from "@/components/SectionsGrid";
import SectionTile from "@/components/SectionTile";
import VenueMosaic from "@/components/VenueMosaic";
import Galeria from "@/components/Galeria";
import Leyenda from "@/components/Leyenda";
import TarjetaFoto from "@/components/TarjetaFoto";
import Tarjetas from "@/components/Tarjetas";
import Logos from "@/components/Logos";
import MosaicTile from "@/components/MosaicTile";
import AgendaSemanal from "@/components/AgendaSemanal";
import VenueSection from "@/components/VenueSection";
import VenuesColumnas from "@/components/VenuesColumnas";
import Familias from "@/components/Familias";
import FamiliaCervezas from "@/components/FamiliaCervezas";
import Cartelera from "@/components/Cartelera";
import Evento from "@/components/Evento";

const token = process.env.STORYBLOK_PREVIEW_TOKEN;

// Sin token el sitio funciona en "modo demo" con el contenido de
// storyblok/paginas. Con token, el contenido viene de Storyblok.
export const storyblokConectado = Boolean(token);

// Cada nombre de la izquierda es el "technical name" del bloque en Storyblok.
export const getStoryblokApi = storyblokInit({
  accessToken: token,
  use: token ? [apiPlugin] : [],
  apiOptions: {
    region: process.env.STORYBLOK_REGION || "eu",
    cache: { type: "none" },
  },
  components: {
    page: Page,
    hero: Hero,
    feature: Feature,
    gallery: Gallery,
    text_block: TextBlock,
    acordeon: Acordeon,
    cards: Cards,
    card: Card,
    details: Details,
    detail_row: DetailRow,
    cta: Cta,
    newsletter: Newsletter,
    beer_list: BeerList,
    cerveza: Cerveza,
    carousel: Carousel,
    slide: Slide,
    sections_grid: SectionsGrid,
    section_tile: SectionTile,
    venue_mosaic: VenueMosaic,
    galeria: Galeria,
    leyenda: Leyenda,
    tarjeta_foto: TarjetaFoto,
    tarjetas: Tarjetas,
    logos: Logos,
    mosaic_tile: MosaicTile,
    agenda: AgendaSemanal,
    venue_section: VenueSection,
    venues_columnas: VenuesColumnas,
    beer_families: Familias,
    beer_family: FamiliaCervezas,
    cartelera: Cartelera,
    evento: Evento,
  },
  enableFallbackComponent: true,
});
