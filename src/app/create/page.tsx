import { CreateWizard } from "@/components/wizard/CreateWizard";

export const metadata = {
  title: "Собрать личный выпуск",
  description: "Создайте персональную историю мира в день рождения.",
};

export default function CreatePage() {
  return <CreateWizard />;
}
