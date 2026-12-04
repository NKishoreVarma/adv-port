import WheelsPress from "../components/WheelsPress";
import Footer from "../components/Footer";

export default function HomePage({ onHoverLabel }) {
  return (
    <>
      <WheelsPress onHoverLabel={onHoverLabel} />
      <Footer />
    </>
  );
}
