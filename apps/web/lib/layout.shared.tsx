import type { BaseLayoutProps } from "fumadocs-ui/layouts/shared";
import { Mark } from "@/components/mark";

export const github = "https://github.com/clipinfit/convex-teams";
export const npm = "https://www.npmjs.com/package/@clipin/convex-teams";

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: (
        <span className="brand">
          <Mark size={26} />
          convex-teams
        </span>
      ),
    },
    githubUrl: github,
  };
}
