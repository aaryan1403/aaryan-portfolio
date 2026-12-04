import { EditorialCaseStudy } from "@/components/portfolio/case-study/editorial-case-study";
import { getCaseStudyBySlug } from "@/data/case-studies";

type CaseStudyViewProps = {
  slug: string;
  isDark: boolean;
  onClose: () => void;
  onOpenCaseStudy?: (slug: string) => void;
};

/** Opens a case study by its slug in the long-read layout; an unknown slug renders nothing. */
export function CaseStudyView({ slug, isDark, onClose, onOpenCaseStudy }: CaseStudyViewProps) {
  const study = getCaseStudyBySlug(slug);
  if (!study) return null;
  return <EditorialCaseStudy study={study} isDark={isDark} onClose={onClose} onOpenCaseStudy={onOpenCaseStudy} />;
}
