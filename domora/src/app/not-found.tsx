import { ButtonLink } from "@/components/ui/button";
import { Container } from "@/components/ui/container";

export default function NotFound() {
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <p className="font-serif text-8xl text-accent/30">404</p>
      <h1 className="mt-4 font-serif text-4xl">Сторінку не знайдено</h1>
      <p className="mt-3 max-w-md text-foreground/70">Можливо, оголошення вже знято з публікації або посилання застаріло.</p>
      <ButtonLink href="/catalog" size="lg" className="mt-8">
        До каталогу
      </ButtonLink>
    </Container>
  );
}
