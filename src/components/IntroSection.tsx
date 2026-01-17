import { motion } from "framer-motion";

export const IntroSection = () => {
  const lines = [
    "The first cross-chain",
    "lending protocol on Stacks,",
    "powered by Bitcoin security.",
    "Borrow against your",
    "multi-chain portfolio.",
    "Trustless. Efficient.",
    "Decentralized."
  ];

  return (
    <section id="why" className="py-40 bg-card relative overflow-hidden">
      {/* Subtle gradient overlay */}
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent pointer-events-none" />
      
      <div className="container mx-auto px-6">
        <motion.span
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="text-muted-foreground text-sm uppercase tracking-[0.3em] mb-12 block font-medium"
        >
          Meet StackLend
        </motion.span>

        <div className="max-w-5xl">
          {lines.map((line, index) => (
            <div key={index} className="overflow-hidden">
              <motion.span
                initial={{ y: 60, opacity: 0 }}
                whileInView={{ y: 0, opacity: 1 }}
                viewport={{ once: true, margin: "-50px" }}
                transition={{ 
                  duration: 0.6, 
                  delay: 0.08 * index,
                  ease: [0.22, 1, 0.36, 1]
                }}
                className="text-3xl md:text-5xl lg:text-6xl font-bold leading-[1.1] block text-foreground"
              >
                {line}
              </motion.span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
