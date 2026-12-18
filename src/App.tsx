import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { lazy, Suspense, type ComponentType } from "react";
import Index from "./pages/Index";
import PageViewTracker from "./components/PageViewTracker";
import CookieConsent from "./components/CookieConsent";
import { legacyUrls } from "./lib/publicUrls";
import { useDeferredReady } from "./hooks/useDeferredReady";

// Pages that animate with framer-motion load it with the page, wrapped so
// "reduce motion" is still respected; the home page never downloads it up front.
const lazyWithMotion = (load: () => Promise<{ default: ComponentType }>) =>
  lazy(async () => {
    const [{ default: Page }, { MotionConfig }] = await Promise.all([load(), import("framer-motion")]);
    return { default: () => <MotionConfig reducedMotion="user"><Page /></MotionConfig> };
  });

// Toast notifications only appear after an action, so they load after the first screen.
const Toasters = lazy(() => import("./components/Toasters"));
const DeferredToasters = () => {
  const ready = useDeferredReady();
  return ready ? <Suspense fallback={null}><Toasters /></Suspense> : null;
};

const TrabalheConosco = lazyWithMotion(() => import("./pages/TrabalheConosco"));
const Seguranca = lazyWithMotion(() => import("./pages/Seguranca"));
const Contato = lazy(() => import("./pages/Contato"));
const BlogArticle = lazy(() => import("./pages/BlogArticle"));
const BlogPage = lazy(() => import("./pages/Blog"));
const BlogTopic = lazy(() => import("./pages/BlogTopic"));
const DeployCheck = lazy(() => import("./pages/DeployCheck"));
const ReviewStats = lazy(() => import("./pages/ReviewStats"));
const ArticleStats = lazy(() => import("./pages/ArticleStats"));
const Dashboard = lazy(() => import("./pages/Dashboard"));
const BlogAdmin = lazy(() => import("./pages/BlogAdmin"));
const AssistantQuestions = lazy(() => import("./pages/AssistantQuestions"));
const SearchQueries = lazy(() => import("./pages/SearchQueries"));
const NotFound = lazyWithMotion(() => import("./pages/NotFound"));
const ServicePage = lazy(() => import("./pages/ServicePage"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Sobre = lazy(() => import("./pages/Sobre"));



const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem>
        <TooltipProvider>
          <DeferredToasters />
          <BrowserRouter>
            <PageViewTracker />
            <CookieConsent />
            <Suspense fallback={null}>
              <Routes>
                <Route path="/" element={<Index />} />
                <Route path="/trabalhe-conosco" element={<TrabalheConosco />} />
                <Route path="/seguranca" element={<Seguranca />} />
                <Route path="/contato" element={<Contato />} />
                <Route path="/blog" element={<BlogPage />} />
                <Route path="/blog/tema/:slug" element={<BlogTopic />} />
                <Route path="/blog/:slug" element={<BlogArticle />} />
                {Object.keys(legacyUrls).map(path => <Route key={path} path={path} element={<BlogArticle />} />)}
                <Route path="/cantarelliadvocacia.com.br/*" element={<BlogArticle />} />
                <Route path="/advogado-previdenciario-recife" element={<ServicePage />} />
                <Route path="/bpc-loas-recife" element={<ServicePage />} />
                <Route path="/aposentadoria-recife" element={<ServicePage />} />
                <Route path="/auxilio-doenca-negado-recife" element={<ServicePage />} />
                <Route path="/pensao-por-morte-recife" element={<ServicePage />} />
                <Route path="/revisao-de-beneficios-recife" element={<ServicePage />} />
                <Route path="/planejamento-previdenciario-recife" element={<ServicePage />} />
                <Route path="/advogado-previdenciario-olinda" element={<ServicePage />} />
                <Route path="/jaboatao" element={<ServicePage />} />
                <Route path="/paulista" element={<ServicePage />} />
                <Route path="/atendimento-online" element={<ServicePage />} />
                <Route path="/sobre" element={<Sobre />} />
                <Route path="/politica-de-privacidade" element={<Privacy />} />
                <Route path="/verificacao-deploy" element={<DeployCheck />} />
                <Route path="/admin/avaliacoes" element={<ReviewStats />} />
                <Route path="/admin/artigos" element={<ArticleStats />} />
                <Route path="/admin/painel" element={<Dashboard />} />
                <Route path="/admin/blog" element={<BlogAdmin />} />
                <Route path="/admin/duvidas" element={<AssistantQuestions />} />
                <Route path="/admin/buscas" element={<SearchQueries />} />

                {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>

          </BrowserRouter>
        </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
