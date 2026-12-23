import type { Metadata } from "next";
import Link from "next/link";
import { TechnicalArticle } from "@/components/MethodSchema";
import { publicationTitles } from "@/lib/citation-links";
import { publicationMetadata } from "@/lib/publication-metadata";
import { PROJECT_NAME } from "@/lib/site";
import compounds from "@/public/data/2026-12-23/compounds.json";

const path = "/methods/averagine";
const glutathione = compounds.compounds.find(row => row.pubchem_cid === 124886)!;
const composition = [
  ["Carbon", 4.9384, 10],
  ["Hydrogen", 7.7583, 17],
  ["Nitrogen", 1.3577, 3],
  ["Oxygen", 1.4773, 6],
  ["Sulfur", 0.0417, 1],
] as const;
const residueMass = 111.1254;
const scale = glutathione.molecular_weight_da! / residueMass;

export const metadata: Metadata = {
  title: "Averagine in mass spectrometry",
  description: "How averagine estimates a peptide isotope pattern from mass, why the atom counts are fractional and where the model differs from glutathione’s formula.",
  ...publicationMetadata(path, "og-methods.png", "article"),
};

export default function AveraginePage() {
  return <article className="prose">
    <TechnicalArticle path={path} image="og-methods.png" />
    <p className="breadcrumb kicker"><Link href="/methods">Methods</Link> / Mass spectrometry</p>
    <h1>{publicationTitles[path]}</h1>
    <p className="lede">
      Averagine represents the average elemental composition of an amino acid residue in proteins.
      It lets software estimate the pattern of isotope peaks a peptide might produce when its mass
      is known but its molecular formula is uncertain.
    </p>
    <p className="meta">By the {PROJECT_NAME}</p>

    <h2>Why a peptide gives several peaks</h2>
    <p>
      Two molecules with the same sequence can have slightly different masses. For example, one may
      contain a carbon-13 atom where the other has carbon-12. Across many molecules, the relative
      abundances of these variants produce a cluster of peaks called an isotope envelope.
    </p>
    <p>
      More carbon atoms mean more chances to include carbon-13. In a large molecule the most intense
      peak can sit several peaks away from the monoisotopic peak, which corresponds to the most abundant
      isotope of each element. A predicted envelope helps analysts interpret that offset.
    </p>

    <h2>Why the atom counts have decimals</h2>
    <p>
      The Senko model assigns an average residue about 4.94 carbon atoms and 0.04 sulfur atoms.
      Those fractions describe an average across residues. An individual molecule has whole atoms.
      Software scales the average composition to the mass of interest and can use an approximate
      whole-atom formula to predict the envelope.
    </p>
    <h2>How close is the estimate for glutathione?</h2>
    <p>
      The <Link href="/standards/evidence-tier/examples#glutathione-formula">PubChem record for glutathione</Link>{" "}
      gives <code>{glutathione.molecular_formula}</code>. Our{" "}
      <a href="/data/2026-12-23/compounds.json">23 December 2026 snapshot</a> lists a molecular weight
      of {glutathione.molecular_weight_da} Da. Dividing by the average residue mass of about {residueMass} Da
      gives a scale factor of {scale.toFixed(2)}. The middle column uses the unrounded factor.
    </p>
    <div className="table-wrap" role="region" aria-label="Glutathione composition comparison" tabIndex={0}>
      <table>
        <caption>Atom counts at {glutathione.molecular_weight_da} Da</caption>
        <thead>
          <tr><th scope="col">Element</th><th scope="col">Scaled averagine</th><th scope="col">Glutathione</th></tr>
        </thead>
        <tbody>
          {composition.map(([element, mean, count]) => <tr key={element}>
            <th scope="row">{element}</th><td>{(mean * scale).toFixed(2)}</td><td>{count}</td>
          </tr>)}
        </tbody>
      </table>
    </div>
    <p>
      The model puts sulfur close to zero. Glutathione has one sulfur atom, which contributes to the
      isotope pattern through sulfur-34. A short peptide can differ substantially from the protein average.
      When a reliable formula is available, use that composition to predict its isotope pattern.
    </p>
    <p className="note">
      An envelope match alone cannot identify a sequence, confirm the contents of a sample or establish purity.
    </p>
    <h2>Sources and further reading</h2>
    <ul>
      <li>Senko, Beu and McLafferty (1995).{" "}
        <a href="https://doi.org/10.1016/1044-0305(95)00017-8">Determination of monoisotopic masses and ion
        populations for large biomolecules from resolved isotopic distributions</a>.</li>
      <li>The <a href="https://github.com/OpenMS/OpenMS/blob/08ef6d0c2b399117263b1bba948eeb668575c882/src/openms/source/CHEMISTRY/ISOTOPEDISTRIBUTION/CoarseIsotopePatternGenerator.cpp#L164-L174">OpenMS
        implementation</a> gives the elemental averages used here. The table shows fractional estimates
        before conversion to a molecular formula.</li>
      <li>Find the source identifiers in the <Link href="/data#compounds">compound identity table</Link>.</li>
    </ul>
  </article>;
}
