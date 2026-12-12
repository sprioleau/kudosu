import { useEffect } from "react";
import { RiArrowLeftSLine } from "react-icons/ri";
import { useNavigate } from "react-router";
import { IconButton } from "@/components";

export default function BackButton() {
  const navigate = useNavigate();

  // biome-ignore lint/correctness/useExhaustiveDependencies: keeps the original keydown listener registration order
  useEffect(() => {
    const handleGoBack = (e: KeyboardEvent) => {
      if (e.key !== "b") return;
      navigate(-1);
    };

    window.addEventListener("keydown", handleGoBack);
    return () => window.removeEventListener("keydown", handleGoBack);
  }, []);

  return (
    <IconButton
      icon={<RiArrowLeftSLine />}
      onClick={() => navigate(-1)}
    />
  );
}
