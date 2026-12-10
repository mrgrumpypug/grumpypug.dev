import AntennaStage from "./AntennaStage";
import PreviewAccess from "./PreviewAccess";

function Brand() {
  return <a className="brand" href="#top" aria-label="Genie3D home"><img className="brand-icon" src="/favicon.svg" alt="" width="34" height="34"/><img src="/assets/wordmark.svg" alt="Genie3D" width="109" height="30"/></a>;
}

export default function Home() {
  return <div id="top">
    <a className="skip" href="#overview">Skip to content</a>
    <header className="header"><div className="wrap header-inner">
      <Brand/>
      <nav aria-label="Product navigation"><a href="#overview">Overview</a><a href="#workflow">Workflow</a></nav>
      <a className="pill nav-cta" href="#preview">Request access</a>
    </div></header>
    <main>
      <section id="overview" className="hero wrap">
        <div className="hero-copy">
          <div className="kicker"><i/> Local 3D creation</div>
          <h1>Turn a photo<br/>into a <em>3D model.</em></h1>
          <p>Create and refine 3D models on your own computer. Start with a photo or a prompt.</p>
          <div className="hero-actions"><a className="pill solid" href="#preview">Request Preview access</a><a className="pill quiet" href="#workflow">See the workflow</a></div>
        </div>
        <AntennaStage/>
      </section>
      <section className="workflow section-pad" id="workflow">
        <div className="wrap">
          <div className="kicker"><i/> The workflow</div>
          <h2>From reference to mesh.</h2>
          <div className="workflow-grid">
            <figure className="capture"><img src="/assets/viewport.webp" width="1007" height="744" loading="lazy" alt="Genie3D desktop viewport showing a grey car mesh from the rear on a perspective grid."/><figcaption>Development capture <span>18 Oct 2026</span></figcaption></figure>
            <ol className="steps">
              <li><div className="step-icon photo-icon" aria-hidden="true"/><div><h3>Start with a reference</h3><p>Use a photo of your object, or describe it with a prompt to generate a reference image.</p></div></li>
              <li><div className="step-icon mesh-icon" aria-hidden="true"/><div><h3>Generate the mesh</h3><p>Turn the reference into a three-dimensional draft on your own computer.</p></div></li>
              <li><div className="step-icon view-icon" aria-hidden="true"/><div><h3>Inspect and refine</h3><p>Orbit the model in the workspace. Check the silhouette from different angles and refine your draft.</p></div></li>
            </ol>
          </div>
        </div>
      </section>
      <div className="wrap"><PreviewAccess/></div>
    </main>
    <footer><div className="wrap foot"><Brand/><a href="https://grumpypug.dev">grumpypug.dev</a></div></footer>
  </div>;
}
