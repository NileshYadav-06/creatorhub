import PersonLink from "@/components/profile/PersonLink";
import { categories } from "@/lib/communities";
import { getCommunity, getCommunityPath } from "@/lib/community-data";
import { fetchFromApi } from "@/lib/server-api";

export async function generateMetadata({ params }) {
  return { title: `About ${(await getCommunity((await params).slug)).name}` };
}

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "long", timeZone: "UTC" });

export default async function AboutPage({ params }) {
  const { slug } = await params;
  const community = await getCommunity(slug);
  const { description, category, visibility, rules, createdAt, canSeeInside } = community;
  const staff = canSeeInside ? await fetchFromApi(`${getCommunityPath(slug)}/members?role=staff&limit=50`) : null;

  return (
    <div className="space-y-9">
      <section aria-labelledby="about">
        <h2 id="about" className="text-[1.375rem] font-semibold">
          About
        </h2>
        <p className="mt-3 max-w-prose whitespace-pre-line wrap-anywhere">{description}</p>
        <dl className="mt-5 grid max-w-md grid-cols-[auto_1fr] gap-x-6 gap-y-1.5">
          <dt className="text-muted">Category</dt>
          <dd>{categories[category]}</dd>
          <dt className="text-muted">Posts and members</dt>
          <dd>{visibility === "public" ? "Everyone can see them" : "Only members can see them"}</dd>
          <dt className="text-muted">Started</dt>
          <dd>{dateFormat.format(new Date(createdAt))}</dd>
        </dl>
      </section>

      <section aria-labelledby="rules">
        <h2 id="rules" className="text-[1.375rem] font-semibold">
          Rules
        </h2>
        {rules.length === 0 ? (
          <p className="mt-3 text-muted">This community has no rules of its own.</p>
        ) : (
          <ol className="mt-3 max-w-prose list-decimal space-y-2 pl-6 wrap-anywhere">
            {rules.map((rule, index) => (
              <li key={index}>{rule}</li>
            ))}
          </ol>
        )}
      </section>

      {staff && (
        <section aria-labelledby="staff">
          <h2 id="staff" className="mb-4 text-[1.375rem] font-semibold">
            Owner and moderators
          </h2>
          <ul className="space-y-4">
            {staff.items.map((person) => (
              <li key={person.username} className="flex">
                <PersonLink person={person} note={person.role} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
