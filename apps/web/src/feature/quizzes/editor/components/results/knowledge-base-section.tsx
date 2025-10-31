import { CanvasSection } from '../ui/canvas-section';
import { DocumentsInput } from './documents-input';
import { ImagesInput } from './images-input';
import { LinksSection } from './links-section';

export function KnowledgeBaseSection() {
  return (
    <CanvasSection
      title="Knowledge Base"
      subtitle="Provide context documents, images, and links that the AI can reference when generating results"
    >
      <div className="space-y-12">
        {/* Documents Subsection */}
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-1">Documents</h4>
          <p className="text-sm text-slate-600 mb-4">
            Upload context documents to help the AI generate more informed and personalized results
            at runtime.
          </p>
          <DocumentsInput />
        </div>

        <div className="border-t border-slate-200" />

        {/* Images Subsection */}
        <div>
          <h4 className="text-sm font-semibold text-slate-900 mb-1">Images</h4>
          <p className="text-sm text-slate-600 mb-4">
            The LLM may include these images in results as it sees fit, or per your instructions
          </p>
          <ImagesInput />
        </div>

        <div className="border-t border-slate-200" />

        {/* Links Subsection */}
        <LinksSection />
      </div>
    </CanvasSection>
  );
}
