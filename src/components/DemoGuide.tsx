import Link from "next/link";
import { switchDemoView } from "@/app/demo/actions";

/** Guided tour shown on the dashboard of a demo sandbox. */
export function DemoGuide() {
  return (
    <section className="band guide"><div className="wrap">
      <details open>
        <summary><b>Guided tour</b> · five things to try, about five minutes</summary>
        <ol className="tour">
          <li><b>Review a submission.</b> In the review inbox below, open <i>Lumbre Microfinanzas · ESAP-05</i>. Claude has read the staff grievance procedure and suggests accepting it.</li>
          <li><b>Send one back.</b> Open <i>Kijani SME Finance · ESAP-02</i>. Only 61% of credit officers were trained against a target of 80%, so Claude drafts a request for changes.</li>
          <li><b>From data room to ESAP.</b> Open <Link href="/manager/assessments">Assessments</Link> and the Alto Verde data room: eight documents, the E&amp;S gaps found and a draft action plan you can turn into a live ESAP.</li>
          <li><b>See it as the investee.</b> <form action={switchDemoView} style={{ display: "inline" }}><button className="link">Switch to the investee portal</button></form>, upload any PDF to an open item, then switch back and see it arrive pre-screened.</li>
          <li><b>Chase what is late.</b> Under follow-ups, let Claude draft a reminder email for an investee with overdue items.</li>
        </ol>
      </details>
    </div></section>
  );
}
