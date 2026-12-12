import { BsLightbulb } from "react-icons/bs";
import useGameStore from "@/store";

const HintIcon = () => {
  const hintsRemaining = useGameStore((s) => s.hintsRemaining);

  return (
    <div
      className="data-icon"
      data-icon-label={hintsRemaining}
    >
      <BsLightbulb />
    </div>
  );
};

export default HintIcon;
