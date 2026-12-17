import { Loader2 } from "lucide-react";

export const PageLoader = () => (
  <div className="flex justify-center items-center min-h-[70vh]">
    <Loader2 className="w-12 h-12 animate-spin text-gray-400" role="status" aria-label="loading" />
  </div>
);

export default PageLoader;
