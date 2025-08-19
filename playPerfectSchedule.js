class PlayPerfectScheduler {
    constructor(teams, games) {
        this.teams = teams;
        this.games = games;
    }

    generateMatchups() {
        // Verify we have the correct number of teams for a perfect schedule
        if (this.teams.length !== (this.games.length * 2) + 1) {
            throw new Error('Perfect schedule requires (games*2)+1 teams');
        }

        const matchups = [];
        
        // 1) Create array with BYE at front
        let positions = ['BYE', ...this.teams];
        const totalRounds = positions.length - 1;
        
        // Generate all rounds
        for (let round = 0; round < totalRounds; round++) {
            // 2) First position plays last position
            if (positions[0] !== 'BYE' && positions[positions.length - 1] !== 'BYE') {
                matchups.push({
                    teams: [positions[0], positions[positions.length - 1]],
                    game: null,
                    round: round + 1
                });
            }
            
            // Then pair up remaining teams
            for (let i = 1; i < positions.length / 2; i++) {
                const j = positions.length - 1 - i;
                if (positions[i] !== 'BYE' && positions[j] !== 'BYE') {
                    matchups.push({
                        teams: [positions[i], positions[j]],
                        game: null,
                        round: round + 1
                    });
                }
            }
            
            // 3) Move second element to end
            const secondElement = positions[1];
            positions = [
                positions[0],
                ...positions.slice(2),
                secondElement
            ];
        }
        
        return matchups;
    }

    assignGames(matchups, teamGameCounts) {
        // Group matchups by round
        const roundMatchups = {};
        matchups.forEach(m => {
            roundMatchups[m.round] = roundMatchups[m.round] || [];
            roundMatchups[m.round].push(m);
        });

        // For each round
        const totalRounds = Math.max(...matchups.map(m => m.round));
        for (let round = 1; round <= totalRounds; round++) {
            const roundGames = roundMatchups[round] || [];
            
            // For each matchup in this round
            roundGames.forEach((matchup, index) => {
                // Assign game based on position in round
                const game = this.games[index % this.games.length];
                matchup.game = game;
                
                // Update game counts
                const [team1, team2] = matchup.teams;
                teamGameCounts[team1].byGame[game]++;
                teamGameCounts[team2].byGame[game]++;
                teamGameCounts[team1].total++;
                teamGameCounts[team2].total++;
            });
        }

        return matchups;
    }
}